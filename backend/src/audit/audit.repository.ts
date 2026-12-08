import type { Transaction } from '../database/database.js';
import { auditLog } from '../database/schema/index.js';

export type AuditEntry = typeof auditLog.$inferInsert;

// Takes the caller's transaction, so the change and its record are saved together or not at all.
export async function recordAudit(
  tx: Transaction,
  entry: AuditEntry,
): Promise<void> {
  await tx.insert(auditLog).values(entry);
}
