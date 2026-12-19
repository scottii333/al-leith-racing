import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import type { PoolConfig } from 'pg';

// Any fixed number: two migrate tasks started by mistake take turns instead of building the same table twice.
const MIGRATION_LOCK = 41_000_001;

// Applies the files in drizzle/ that have not run yet, oldest first, and does nothing when all have run (safe to run again).
export async function runMigrations(
  connection: PoolConfig,
  migrationsFolder: string,
) {
  // One connection only, because the lock belongs to the connection that took it.
  const db = drizzle({ connection: { ...connection, max: 1 } });
  try {
    await db.$client.query('select pg_advisory_lock($1)', [MIGRATION_LOCK]);
    await migrate(db, { migrationsFolder });
  } finally {
    await db.$client.end();
  }
}
