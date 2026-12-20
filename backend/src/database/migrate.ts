import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import type { PoolConfig } from 'pg';
import { applyAppAccess, setDefaultAccess } from './app-access.js';

// Any fixed number: two migrate tasks started by mistake take turns instead of building the same table twice.
const MIGRATION_LOCK = 41_000_001;

// Applies the files in drizzle/ that have not run yet, oldest first, and does nothing when all have run (safe to run again).
// With appRole, the server's user is also given its rights on what the files built (src/database/app-access.ts).
export async function runMigrations(
  connection: PoolConfig,
  migrationsFolder: string,
  appRole?: string,
) {
  // One connection only, because the lock belongs to the connection that took it.
  const db = drizzle({ connection: { ...connection, max: 1 } });
  try {
    await db.$client.query('select pg_advisory_lock($1)', [MIGRATION_LOCK]);
    if (appRole) await setDefaultAccess(db.$client, appRole);
    await migrate(db, { migrationsFolder });
    if (appRole) await applyAppAccess(db.$client, appRole);
  } finally {
    await db.$client.end();
  }
}
