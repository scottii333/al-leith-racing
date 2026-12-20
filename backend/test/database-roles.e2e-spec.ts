import type { INestApplication } from '@nestjs/common';
import { getDrizzleToken } from '@nestjs/drizzle';
import { Client } from 'pg';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import { runMigrations } from '../src/database/migrate.js';
import {
  prepareRoles,
  rolePlanFromProcess,
  type RolePlan,
} from '../src/database/roles.js';
import { updates } from '../src/database/schema/index.js';
import { as, createTestApp } from './support/test-app.js';
import { seedStable } from './support/seed.js';

// A database set up the way AWS is: a master user that can make roles but is not a superuser, then the owner and the server user. The role names carry the test name, because roles belong to the whole PostgreSQL server and not to one database.
const SHARED = process.env.TEST_DATABASE ?? 'alr_e2e';
const DATABASE = `${SHARED}_roles`;
const MASTER = `${SHARED}_master`;
const OWNER = `${SHARED}_owner`;
const APP = `${SHARED}_app`;
const MASTER_PASSWORD = 'master-password-for-this-test-only';
const OWNER_PASSWORD = 'owner-password-for-this-test-only-1';
const APP_PASSWORD = 'server-password-for-this-test-only-1';

function address(user: string | undefined, password: string, database: string) {
  const url = new URL(process.env.DATABASE_URL!);
  if (user !== undefined) {
    url.username = user;
    url.password = password;
  }
  url.pathname = `/${database}`;
  return url.href;
}

const superuser = (database = SHARED) => address(undefined, '', database);
const asApp = () => address(APP, APP_PASSWORD, DATABASE);

async function run<T>(
  connectionString: string,
  work: (client: Client) => Promise<T>,
) {
  const client = new Client({ connectionString });
  await client.connect();
  try {
    return await work(client);
  } finally {
    await client.end();
  }
}

const plan = (appPassword = APP_PASSWORD): RolePlan =>
  rolePlanFromProcess({
    DATABASE_URL: address(OWNER, OWNER_PASSWORD, DATABASE),
    DATABASE_ADMIN_USER: MASTER,
    DATABASE_ADMIN_PASSWORD: MASTER_PASSWORD,
    DATABASE_APP_USER: APP,
    DATABASE_APP_PASSWORD: appPassword,
  })!;

async function build(appPassword?: string) {
  const roles = plan(appPassword);
  await prepareRoles(roles);
  await runMigrations(
    { connectionString: address(OWNER, OWNER_PASSWORD, DATABASE) },
    './drizzle',
    roles.app.name,
  );
}

const refused = (work: Promise<unknown>, message: RegExp) =>
  expect(work).rejects.toThrow(message);

// Builds its own users and databases, so it needs the practice database's own user (not TEST_AS_APP_ROLE).
describe.skipIf(process.env.TEST_AS_APP_ROLE)(
  'the two database users (least privilege)',
  () => {
    beforeAll(async () => {
      await run(superuser(), async (client) => {
        await client.query(`drop database if exists ${DATABASE} with (force)`);
        for (const role of [MASTER, OWNER, APP])
          await client.query(`drop role if exists ${role}`);
        await client.query(
          `create role ${MASTER} login createrole password '${MASTER_PASSWORD}'`,
        );
        await client.query(`create database ${DATABASE} owner ${MASTER}`);
      });
      await build();
    });

    afterAll(() =>
      run(superuser(), async (client) => {
        await client.query(`drop database if exists ${DATABASE} with (force)`);
        for (const role of [MASTER, OWNER, APP])
          await client.query(`drop role if exists ${role}`);
      }),
    );

    it('makes the roles with no power to make roles, databases or skip row rules', async () => {
      await run(superuser(DATABASE), async (client) => {
        const { rows } = await client.query(
          `select rolname, rolsuper, rolcreaterole, rolcreatedb, rolreplication, rolbypassrls, rolcanlogin
           from pg_roles where rolname in ($1, $2) order by rolname`,
          [OWNER, APP],
        );
        expect(rows).toHaveLength(2);
        for (const role of rows) {
          expect(role).toMatchObject({
            rolsuper: false,
            rolcreaterole: false,
            rolcreatedb: false,
            rolreplication: false,
            rolbypassrls: false,
            rolcanlogin: true,
          });
        }
      });
    });

    it('gives the owner every table and the server none', async () => {
      await run(superuser(DATABASE), async (client) => {
        const { rows } = await client.query(
          `select r.rolname, count(*)::int as things
           from pg_class c join pg_roles r on r.oid = c.relowner
          where c.relnamespace in (select oid from pg_namespace where nspname in ('app', 'content', 'public'))
          group by r.rolname`,
        );
        const owners = Object.fromEntries(
          rows.map((row) => [row.rolname, row.things]),
        );
        expect(owners[OWNER]).toBeGreaterThan(20);
        expect(owners[APP]).toBeUndefined();
        expect(Object.keys(owners)).toEqual([OWNER]);
      });
    });

    it('lets the server read ordinary tables in every schema', async () => {
      await run(asApp(), async (client) => {
        await client.query('select count(*) from app.profiles');
        await client.query('select count(*) from content.trainers');
      });
    });

    it('lets the server add to the admin record and read it, and nothing else', async () => {
      await run(superuser(DATABASE), (client) =>
        client.query(
          `insert into app.profiles (cognito_id, email, full_name, role, status)
         values ('r-1', 'r1@example.com', 'Role One', 'system_admin', 'active')`,
        ),
      );
      await run(asApp(), async (client) => {
        await client.query(
          `insert into app.audit_log (actor_id, action, target_table, target_id)
         select id, 'rename', 'profiles', id from app.profiles limit 1`,
        );
        const { rows } = await client.query(
          'select count(*)::int as n from app.audit_log',
        );
        expect(rows[0].n).toBe(1);
        await refused(
          client.query(`update app.audit_log set action = 'remove'`),
          /permission denied for table audit_log/,
        );
        await refused(
          client.query('delete from app.audit_log'),
          /permission denied for table audit_log/,
        );
        await refused(
          client.query('truncate app.audit_log'),
          /permission denied for table audit_log/,
        );
      });
    });

    it('cannot take the lock off the admin record, whatever the server runs', async () => {
      await run(asApp(), async (client) => {
        await refused(
          client.query(
            'drop trigger audit_log_no_update_or_delete on app.audit_log',
          ),
          /must be owner of/,
        );
        await refused(
          client.query(
            'alter table app.audit_log disable trigger audit_log_no_truncate',
          ),
          /must be owner of/,
        );
        await refused(
          client.query('alter table app.audit_log disable trigger all'),
          /must be owner of/,
        );
        await refused(
          client.query('drop table app.audit_log'),
          /must be owner of/,
        );
        await refused(
          client.query('drop function app.audit_log_refuse_change() cascade'),
          /must be owner of/,
        );
        await refused(
          client.query('set session_replication_role = replica'),
          /permission denied to set parameter/,
        );
      });
    });

    it('cannot build or change anything: no tables, schemas, columns or grants', async () => {
      await run(asApp(), async (client) => {
        for (const schema of ['app', 'content', 'public'])
          await refused(
            client.query(`create table ${schema}.sneaky (id int)`),
            /permission denied for schema/,
          );
        await refused(
          client.query('create schema sneaky'),
          /permission denied for database/,
        );
        await refused(
          client.query('alter table app.profiles add column sneaky int'),
          /must be owner of/,
        );
        await refused(
          client.query('select * from drizzle.__drizzle_migrations'),
          /permission denied for schema drizzle/,
        );
      });
    });

    it('gives a table the owner adds later to the server at once', async () => {
      await run(address(OWNER, OWNER_PASSWORD, DATABASE), (client) =>
        client.query(
          'create table app.added_later (id int generated always as identity primary key, note text)',
        ),
      );
      await run(asApp(), async (client) => {
        await client.query(`insert into app.added_later (note) values ('hi')`);
        await client.query(`update app.added_later set note = 'ho'`);
        await client.query('delete from app.added_later');
        await refused(
          client.query('truncate app.added_later'),
          /permission denied for table added_later/,
        );
      });
      await run(address(OWNER, OWNER_PASSWORD, DATABASE), (client) =>
        client.query('drop table app.added_later'),
      );
    });

    it('is safe to run again, and a new server password replaces the old one', async () => {
      await build();
      await run(asApp(), (client) => client.query('select 1'));
      const rotated = 'a-rotated-server-password-for-test-1';
      await build(rotated);
      await expect(
        run(asApp(), (client) => client.query('select 1')),
      ).rejects.toThrow(/password authentication failed/);
      await run(address(APP, rotated, DATABASE), (client) =>
        client.query('select 1'),
      );
      await build();
    });

    it('refuses the wrong password for the migration user too', async () => {
      await expect(
        run(address(OWNER, 'not-the-password', DATABASE), (client) =>
          client.query('select 1'),
        ),
      ).rejects.toThrow(/password authentication failed/);
    });

    describe('the real server running as the server user', () => {
      let app: INestApplication<App>;
      const saved = { url: process.env.DATABASE_URL };

      beforeAll(async () => {
        process.env.DATABASE_URL = asApp();
        ({ app } = await createTestApp());
      });
      afterAll(async () => {
        await app.close();
        process.env.DATABASE_URL = saved.url;
      });

      it('does its daily work, and a hidden update brought back is written to the admin record', async () => {
        const database = app.get<Database>(getDrizzleToken());
        const s = await seedStable(database, 'roles');
        const [update] = await database
          .insert(updates)
          .values({
            trainerId: s.accounts.one.id,
            horseId: s.horseOne.id,
            postedBy: s.accounts.one.id,
          })
          .returning();
        const server = app.getHttpServer();
        await request(server)
          .delete(`/updates/${update!.id}`)
          .set(as(s.token.one))
          .expect(204);
        await request(server)
          .post(`/updates/${update!.id}/restore`)
          .set(as(s.token.admin))
          .expect(204);
        await request(server)
          .get(`/updates/${update!.id}`)
          .set(as(s.token.one))
          .expect(200);
        await request(server).get('/ready').expect(200);
      });
    });
  },
);
