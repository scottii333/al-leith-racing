import { runMigrations } from '../../src/database/migrate.js';
import { onServer } from './global-setup.js';

// An empty database for one test file, for when rows of other files would change its answers, or its rows theirs.
// Load the server only after this: it reads its settings once. The restricted user of TEST_AS_APP_ROLE cannot make one.
export async function onOwnDatabase(ending: string) {
  const shared = process.env.DATABASE_URL!;
  const name = `${process.env.TEST_DATABASE ?? 'alr_e2e'}_${ending}`;
  const address = new URL(shared);
  address.pathname = `/${name}`;
  const drop = `drop database if exists ${name} with (force)`;
  await onServer(shared, drop);
  await onServer(shared, `create database ${name}`);
  await runMigrations({ connectionString: address.href }, './drizzle');
  process.env.DATABASE_URL = address.href;
  return async () => {
    process.env.DATABASE_URL = shared;
    await onServer(shared, drop);
  };
}
