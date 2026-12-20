import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  and,
  count,
  desc,
  eq,
  inArray,
  isNull,
  lt,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';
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

// A trainer's own horse is also called `horses` in the record, so a public horse is told apart by its id.
function contentFilter(content: NonNullable<AuditPage['content']>): SQL {
  switch (content) {
    case 'wins':
      return eq(auditLog.targetTable, 'wins');
    case 'team':
      return eq(auditLog.targetTable, 'trainers');
    case 'horses':
      return and(
        eq(auditLog.targetTable, 'horses'),
        inArray(auditLog.targetId, sql`(select id from content.horses)`),
      ) as SQL;
    case 'stable_numbers':
      return eq(auditLog.targetTable, 'stable_facts');
  }
}

// What the Filter sheet's "Show" line means in terms of how entries are saved.
function showFilter(show: NonNullable<AuditPage['show']>): SQL | undefined {
  switch (show) {
    case 'invites':
      return eq(auditLog.action, 'invite');
    case 'name_corrections':
      return eq(auditLog.action, 'rename');
    case 'access_removed':
      return and(
        eq(auditLog.action, 'remove'),
        eq(auditLog.targetTable, 'profiles'),
      );
    case 'reports_closed':
      return eq(auditLog.action, 'close_report');
    case 'hidden_or_restored':
      return inArray(auditLog.action, ['hide', 'restore']);
    case 'race_days_removed':
      return and(
        eq(auditLog.action, 'remove'),
        eq(auditLog.targetTable, 'race_days'),
      );
    case 'content_changes':
      return and(
        inArray(auditLog.action, [
          'create',
          'update',
          'reorder',
          'hide',
          'restore',
        ]),
        or(
          contentFilter('wins'),
          contentFilter('team'),
          contentFilter('horses'),
          contentFilter('stable_numbers'),
        ),
      );
  }
}

// The month and year are read in the phone's time zone, so an entry at 1 am on the 1st is not counted in the month before.
function filters(page: AuditPage): SQL[] {
  const day = sql`${auditLog.createdAt} at time zone ${page.timeZone}`;
  return [
    page.show ? showFilter(page.show) : undefined,
    page.reported
      ? sql`${auditLog.details}->>'kind' = ${page.reported}`
      : undefined,
    page.content ? contentFilter(page.content) : undefined,
    page.year === undefined
      ? undefined
      : sql`extract(year from ${day}) = ${page.year}`,
    page.month === undefined
      ? undefined
      : sql`extract(month from ${day}) = ${page.month}`,
  ].filter((condition) => condition !== undefined);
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
          // A deleted account shows as "Deleted account" in the app, never as its emptied row.
          isNull(target.deletedAt),
        ),
      )
      .where(
        and(
          ...filters(page),
          page.after === undefined ? undefined : lt(auditLog.id, page.after),
        ),
      )
      .orderBy(desc(auditLog.id))
      .limit(page.limit + 1);
  }

  // How many entries the filter matches in all, not just on this page; the sheet's "Show N entries".
  async total(page: AuditPage): Promise<number> {
    const [row] = await this.db
      .select({ total: count() })
      .from(auditLog)
      .where(and(...filters(page)));
    return row?.total ?? 0;
  }
}
