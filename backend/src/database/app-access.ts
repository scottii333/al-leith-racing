import type { Pool } from 'pg';
import { quote } from './roles.js';

// Tables the server may add to and read but never change or remove from: the admin record (R14).
export const APPEND_ONLY_TABLES = ['app.audit_log'] as const;

// Before the change files: every table and sequence the migration user makes from now on is open to the server user, so a new table needs no extra step.
export async function setDefaultAccess(pool: Pool, appRole: string) {
  const app = quote(appRole);
  await pool.query(
    `ALTER DEFAULT PRIVILEGES GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO ${app}`,
  );
  await pool.query(
    `ALTER DEFAULT PRIVILEGES GRANT USAGE, SELECT ON SEQUENCES TO ${app}`,
  );
}

// After the change files: the server user gets exactly the four row rights on what exists, and the append-only tables keep only reading and adding. TRUNCATE and every other right are never given.
export async function applyAppAccess(pool: Pool, appRole: string) {
  const app = quote(appRole);
  const schemas = await pool.query<{ name: string }>(
    `select nspname as name from pg_namespace
      where nspowner = (select oid from pg_roles where rolname = current_user)
        and nspname <> 'drizzle'`,
  );
  for (const { name } of schemas.rows) {
    const schema = quote(name);
    await pool.query(`REVOKE CREATE ON SCHEMA ${schema} FROM PUBLIC`);
    await pool.query(`GRANT USAGE ON SCHEMA ${schema} TO ${app}`);
    await pool.query(
      `GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA ${schema} TO ${app}`,
    );
    await pool.query(
      `GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA ${schema} TO ${app}`,
    );
  }
  // The default rights above also reached the list of applied change files; the server has no business there.
  await pool.query(`REVOKE ALL ON SCHEMA drizzle FROM ${app}`);
  await pool.query(`REVOKE ALL ON ALL TABLES IN SCHEMA drizzle FROM ${app}`);
  await pool.query(`REVOKE ALL ON ALL SEQUENCES IN SCHEMA drizzle FROM ${app}`);
  for (const table of APPEND_ONLY_TABLES) {
    const found = await pool.query<{ found: string | null }>(
      'select to_regclass($1) as found',
      [table],
    );
    if (found.rows[0]!.found === null) continue;
    await pool.query(`REVOKE ALL ON TABLE ${table} FROM ${app}`);
    await pool.query(`GRANT SELECT, INSERT ON TABLE ${table} TO ${app}`);
  }
}
