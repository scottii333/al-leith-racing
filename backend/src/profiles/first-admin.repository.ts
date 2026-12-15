import { and, eq, ne, sql } from 'drizzle-orm';
import type { Database, Transaction } from '../database/database.js';
import { pgErrorCode, UNIQUE_VIOLATION } from '../database/errors.js';
import { profiles } from '../database/schema/index.js';
import type { FirstAdmin } from './first-admin.schemas.js';

export type FirstAdminResult =
  | { done: true; id: string }
  | { done: false; reason: 'admin-exists' | 'already-used' };

// Any number: it only has to be the same for every run of this command.
const FIRST_ADMIN_LOCK = 4_101_001;

// Only while the stable has no system admin, so the command can never add a second one later.
export async function createFirstAdmin(
  db: Database | Transaction,
  admin: FirstAdmin,
): Promise<FirstAdminResult> {
  try {
    return await db.transaction(async (tx) => {
      // Two runs at the same moment wait for each other, so both cannot see "no admin yet".
      await tx.execute(sql`select pg_advisory_xact_lock(${FIRST_ADMIN_LOCK})`);
      const [existing] = await tx
        .select({ id: profiles.id })
        .from(profiles)
        .where(
          and(
            eq(profiles.role, 'system_admin'),
            ne(profiles.status, 'removed'),
          ),
        );
      if (existing) return { done: false, reason: 'admin-exists' } as const;
      const [row] = await tx
        .insert(profiles)
        .values({ ...admin, role: 'system_admin', status: 'active' })
        .returning({ id: profiles.id });
      return { done: true, id: row!.id } as const;
    });
  } catch (error) {
    if (pgErrorCode(error) === UNIQUE_VIOLATION)
      return { done: false, reason: 'already-used' };
    throw error;
  }
}
