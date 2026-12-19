import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Client } from 'pg';

// The full-server tests get their own empty database, built from the migration files, and remove it after.
// The practice data on this computer is never touched. A second run at the same time can pick another name with TEST_DATABASE.
const TEST_DATABASE = process.env.TEST_DATABASE ?? 'alr_e2e';

async function onServer(baseUrl: string, statement: string) {
  const client = new Client({ connectionString: baseUrl });
  await client.connect();
  try {
    await client.query(statement);
  } finally {
    await client.end();
  }
}

export default async function setup() {
  if (!process.env.DATABASE_URL) process.loadEnvFile('.env');
  const baseUrl = process.env.DATABASE_URL!;
  const testUrl = new URL(baseUrl);
  testUrl.pathname = `/${TEST_DATABASE}`;

  await onServer(
    baseUrl,
    `drop database if exists ${TEST_DATABASE} with (force)`,
  );
  await onServer(baseUrl, `create database ${TEST_DATABASE}`);
  const client = new Client({ connectionString: testUrl.href });
  await client.connect();
  await migrate(drizzle({ client }), { migrationsFolder: './drizzle' });
  await client.end();
  process.env.DATABASE_URL = testUrl.href;

  return () =>
    onServer(baseUrl, `drop database if exists ${TEST_DATABASE} with (force)`);
}
