import { createHash, createHmac, pbkdf2Sync, randomBytes } from 'node:crypto';
import { Client, type PoolConfig } from 'pg';
import { z } from 'zod';
import { databaseEnvSchema } from '../config/database-env.js';
import { databaseConnection } from './connection.js';

// Lower-case letters, digits and underscores, so a name is safe to put in a statement once quoted.
const ROLE_NAME = /^[a-z][a-z0-9_]{2,40}$/;
// Long enough that a guess is not realistic; the generated passwords in Secrets Manager are 32.
const MIN_PASSWORD = 20;

export interface RolePlan {
  /** The master user of the database (on AWS: alr_admin). Used only to make the two roles. */
  admin: PoolConfig;
  owner: { name: string; password: string };
  app: { name: string; password: string };
}

const rolesShape = z.object({
  DATABASE_ADMIN_USER: z.string().regex(ROLE_NAME).optional(),
  DATABASE_ADMIN_PASSWORD: z.string().min(1).optional(),
  DATABASE_APP_USER: z.string().regex(ROLE_NAME).default('alr_app'),
  DATABASE_APP_PASSWORD: z.string().min(MIN_PASSWORD).optional(),
});

// Undefined when the master user is not given: then the migrate task only applies the change files (this computer).
export function rolePlanFromProcess(
  environment: NodeJS.ProcessEnv = process.env,
): RolePlan | undefined {
  const asked = rolesShape.safeParse(environment);
  if (!asked.success) throw new Error(z.prettifyError(asked.error));
  const given = asked.data;
  if (
    given.DATABASE_ADMIN_USER === undefined &&
    given.DATABASE_ADMIN_PASSWORD === undefined &&
    given.DATABASE_APP_PASSWORD === undefined
  )
    return undefined;
  if (
    given.DATABASE_ADMIN_USER === undefined ||
    given.DATABASE_ADMIN_PASSWORD === undefined ||
    given.DATABASE_APP_PASSWORD === undefined
  )
    throw new Error(
      'DATABASE_ADMIN_USER, DATABASE_ADMIN_PASSWORD and DATABASE_APP_PASSWORD go together',
    );

  const settings = databaseEnvSchema.safeParse(environment);
  if (!settings.success) throw new Error(z.prettifyError(settings.error));
  const url = new URL(settings.data.DATABASE_URL);
  const ownerName = decodeURIComponent(url.username);
  const ownerPassword =
    settings.data.DATABASE_PASSWORD ?? decodeURIComponent(url.password);
  if (!ROLE_NAME.test(ownerName) || ownerPassword.length < MIN_PASSWORD)
    throw new Error(
      `The migration user in DATABASE_URL needs a name like alr_owner and a password of ${MIN_PASSWORD} characters or more`,
    );
  const names = [given.DATABASE_ADMIN_USER, ownerName, given.DATABASE_APP_USER];
  if (new Set(names).size !== names.length)
    throw new Error(
      'The master user, the migration user and the server user must be three different users',
    );

  url.username = given.DATABASE_ADMIN_USER;
  url.password = '';
  return {
    admin: databaseConnection({
      ...settings.data,
      DATABASE_URL: url.href,
      DATABASE_PASSWORD: given.DATABASE_ADMIN_PASSWORD,
    }),
    owner: { name: ownerName, password: ownerPassword },
    app: {
      name: given.DATABASE_APP_USER,
      password: given.DATABASE_APP_PASSWORD,
    },
  };
}

// The password is sent as PostgreSQL's own stored form (SCRAM-SHA-256, RFC 5802), so the plain password never sits in a statement or a database log.
export function scramVerifier(password: string, salt = randomBytes(16)) {
  const rounds = 4096;
  const salted = pbkdf2Sync(password, salt, rounds, 32, 'sha256');
  const hmac = (key: Buffer, text: string) =>
    createHmac('sha256', key).update(text).digest();
  const storedKey = createHash('sha256')
    .update(hmac(salted, 'Client Key'))
    .digest();
  const serverKey = hmac(salted, 'Server Key');
  return `SCRAM-SHA-256$${rounds}:${salt.toString('base64')}$${storedKey.toString('base64')}:${serverKey.toString('base64')}`;
}

export const quote = (name: string) => `"${name.replaceAll('"', '""')}"`;

async function putRole(
  client: Client,
  role: { name: string; password: string },
) {
  const found = await client.query(
    'select 1 from pg_roles where rolname = $1',
    [role.name],
  );
  const verb = found.rowCount === 0 ? 'CREATE' : 'ALTER';
  // A new role has no extra powers by default. A changed one is not repaired here, because a master user without those powers is not allowed to touch them; it is refused below.
  await client.query(
    `${verb} ROLE ${quote(role.name)} LOGIN PASSWORD '${scramVerifier(role.password)}'`,
  );
  const powers = await client.query(
    `select rolsuper or rolcreaterole or rolcreatedb or rolreplication or rolbypassrls as too_much
       from pg_roles where rolname = $1`,
    [role.name],
  );
  if (powers.rows[0].too_much)
    throw new Error(
      `The database user ${role.name} has more powers than allowed (superuser, create roles or databases, replication, or skipping row rules); remove them first`,
    );
}

// Run by the master user before the change files, every time: makes or updates the two roles and the doors they need. Safe to run again.
export async function prepareRoles(plan: RolePlan) {
  const client = new Client(plan.admin);
  await client.connect();
  try {
    const current = await client.query<{ name: string }>(
      'select current_database() as name',
    );
    const database = quote(current.rows[0]!.name);
    const owner = quote(plan.owner.name);
    const app = quote(plan.app.name);
    await client.query('begin');
    await putRole(client, plan.owner);
    await putRole(client, plan.app);
    for (const statement of [
      `GRANT CONNECT ON DATABASE ${database} TO ${owner}, ${app}`,
      // The migration user builds the schemas (app, content, drizzle); the server user never can.
      `GRANT CREATE ON DATABASE ${database} TO ${owner}`,
      `REVOKE CREATE ON SCHEMA public FROM PUBLIC`,
      `GRANT USAGE, CREATE ON SCHEMA public TO ${owner}`,
      `GRANT USAGE ON SCHEMA public TO ${app}`,
    ])
      await client.query(statement);
    await client.query('commit');
  } catch (error) {
    await client.query('rollback').catch(() => undefined);
    throw error;
  } finally {
    await client.end();
  }
}
