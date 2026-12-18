import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, desc, eq, lt } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { Database, Transaction } from '../database/database.js';
import { auditLog, profiles } from '../database/schema/index.js';
import type { AuditPage } from './audit.schemas.js';

export type AuditEntry = typeof auditLog.$inferInsert;

const target = alias(profiles, 'target');

// Takes the caller's transaction, so the change and its record are saved together or not at all. The details never hold a name or email, so a deleted account leaves none behind (decision 0066).
export async function recordAudit(
  tx: Transaction,
  entry: AuditEntry,
): Promise<void> {
  await tx.insert(auditLog).values(entry);
}

@Injectable()
export class AuditRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  // Newest first; the ids only grow, so the last id seen is where the next page starts. The account an entry is about is read live, so a corrected name shows everywhere.
  list(page: AuditPage) {
    return this.db
      .select({
        id: auditLog.id,
        action: auditLog.action,
        targetTable: auditLog.targetTable,
        targetId: auditLog.targetId,
        details: auditLog.details,
        createdAt: auditLog.createdAt,
        actorId: profiles.id,
        actorName: profiles.fullName,
        targetName: target.fullName,
        targetEmail: target.email,
      })
      .from(auditLog)
      .innerJoin(profiles, eq(profiles.id, auditLog.actorId))
      .leftJoin(
        target,
        and(
          eq(auditLog.targetTable, 'profiles'),
          eq(target.id, auditLog.targetId),
        ),
      )
      .where(page.after === undefined ? undefined : lt(auditLog.id, page.after))
      .orderBy(desc(auditLog.id))
      .limit(page.limit + 1);
  }
}
