import { sql } from 'drizzle-orm';
import {
  bigint,
  check,
  index,
  jsonb,
  pgTable,
  text,
  uuid,
} from 'drizzle-orm/pg-core';
import { createdAt } from './columns.js';
import { profiles } from './people.js';

// R14 and decision 2: a record of every admin action and every removal that nobody can change.
// The block on changing or deleting rows is in the migration drizzle/*_audit_log_append_only.
export const auditLog = pgTable(
  'audit_log',
  {
    // A counting number is fine here: nobody outside ever sees it.
    id: bigint('id', { mode: 'number' })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    actorId: uuid('actor_id')
      .notNull()
      .references(() => profiles.id),
    action: text('action').notNull(),
    targetTable: text('target_table').notNull(),
    targetId: uuid('target_id').notNull(),
    details: jsonb('details').notNull().default({}),
    createdAt: createdAt(),
  },
  (t) => [
    check(
      'audit_log_action',
      sql`${t.action} in ('invite', 'rename', 'change_role', 'remove', 'hide', 'restore')`,
    ),
    index('audit_log_actor_id_idx').on(t.actorId),
    index('audit_log_target_idx').on(t.targetTable, t.targetId),
  ],
);
