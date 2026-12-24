import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Client } from 'pg';
import { runMigrations } from '../../src/database/migrate.js';
import { prepareRoles, rolePlanFromProcess } from '../../src/database/roles.js';

// The full-server tests get their own empty database, built from the migration files, and remove it after.
// The practice data on this computer is never touched. A second run at the same time can pick another name with TEST_DATABASE.
const TEST_DATABASE = process.env.TEST_DATABASE ?? 'alr_e2e';
// With TEST_AS_APP_ROLE=1 the whole suite runs as the restricted server user, built the way AWS builds it, to prove the server needs nothing more.
const AS_APP_ROLE = Boolean(process.env.TEST_AS_APP_ROLE);
const OWNER = `${TEST_DATABASE}_owner`;
const APP = `${TEST_DATABASE}_app`;
const PASSWORD = 'password-for-the-test-database-only';

export async function onServer(baseUrl: string, statement: string) {
  const client = new Client({ connectionString: baseUrl });
  await client.connect();
  try {
    await client.query(statement);
  } finally {
    await client.end();
  }
}

const withUser = (url: URL, user: string) => {
  const copy = new URL(url.href);
  copy.username = user;
  copy.password = PASSWORD;
  return copy;
};

async function buildAsRestrictedUsers(testUrl: URL) {
  const owner = withUser(testUrl, OWNER);
  const plan = rolePlanFromProcess({
    DATABASE_URL: owner.href,
    DATABASE_ADMIN_USER: testUrl.username,
    DATABASE_ADMIN_PASSWORD: decodeURIComponent(testUrl.password),
    DATABASE_APP_USER: APP,
    DATABASE_APP_PASSWORD: PASSWORD,
  })!;
  await prepareRoles(plan);
  await runMigrations({ connectionString: owner.href }, './drizzle', APP);
  return withUser(testUrl, APP);
}

export default async function setup() {
  if (!process.env.DATABASE_URL) process.loadEnvFile('.env');
  const baseUrl = process.env.DATABASE_URL!;
  const testUrl = new URL(baseUrl);
  testUrl.pathname = `/${TEST_DATABASE}`;

  const remove = async () => {
    await onServer(
      baseUrl,
      `drop database if exists ${TEST_DATABASE} with (force)`,
    );
    if (AS_APP_ROLE)
      for (const role of [OWNER, APP])
        await onServer(baseUrl, `drop role if exists ${role}`);
  };
  await remove();
  await onServer(baseUrl, `create database ${TEST_DATABASE}`);
  if (AS_APP_ROLE) {
    process.env.DATABASE_URL = (await buildAsRestrictedUsers(testUrl)).href;
    return remove;
  }
  const client = new Client({ connectionString: testUrl.href });
  await client.connect();
  await migrate(drizzle({ client }), { migrationsFolder: './drizzle' });
  await client.end();
  process.env.DATABASE_URL = testUrl.href;

  return remove;
}
