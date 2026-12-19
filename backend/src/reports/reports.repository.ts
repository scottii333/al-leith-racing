import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  and,
  asc,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  lt,
  ne,
  or,
  sql,
} from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { recordAudit } from '../audit/audit.repository.js';
import { ownTrainerOnly, type Member } from '../auth/member.js';
import type { Database } from '../database/database.js';
import {
  pgConstraint,
  pgErrorCode,
  UNIQUE_VIOLATION,
} from '../database/errors.js';
import {
  horses,
  profiles,
  reports,
  updateComments,
  updates,
} from '../database/schema/index.js';
import { notifyAdmins } from '../notifications/notifications.repository.js';
import { removeAccess } from '../profiles/profiles.repository.js';
import { hideComment } from '../updates/update-comments.repository.js';
import { hideUpdate } from '../updates/updates.repository.js';
import type { ReportTarget } from './reports.policy.js';
import {
  readReportsCursor,
  type CreateReport,
  type ReportAction,
  type ReportsPage,
} from './reports.schemas.js';

export type CreateResult = { id: string } | 'already-reported';

// Only the system admin handles reports, so the admin's comments and account cannot be reported (decision 0075).
// A report about the admin would reach the very person it is about, and show who sent it.
const REPORTABLE_ROLES = ['trainer', 'owner'] as const;

// The app shows "99+" past this, so counting further would be wasted work.
export const OPEN_REPORTS_COUNT_CAP = 100;

const reporter = alias(profiles, 'reporter');
const updateTrainer = alias(profiles, 'update_trainer');
const commentAuthor = alias(profiles, 'comment_author');
const reportedAccount = alias(profiles, 'reported_account');
const closer = alias(profiles, 'closer');
const parentComment = alias(updateComments, 'parent_comment');
const author = alias(profiles, 'author');

// The person behind the reported thing: the update's trainer, the comment's writer, or the account itself.
const authorId = sql<string>`coalesce(${updates.trainerId}, ${updateComments.profileId}, ${reports.profileId})`;

export type ReportToClose = NonNullable<
  Awaited<ReturnType<ReportsRepository['findToClose']>>
>;

// An update of a removed horse is hidden too, so it cannot be reported (decision 0077); one about no horse can.
const shownHorse = and(
  eq(horses.id, updates.horseId),
  isNull(horses.deletedAt),
);
const horseShownOrNone = or(isNull(updates.horseId), isNotNull(horses.id));

@Injectable()
export class ReportsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  // R3 in the query, as on the update's own page: another trainer's or a removed update is simply not found.
  private visibleUpdates(member: Member) {
    const own = ownTrainerOnly(member);
    return and(
      isNull(updates.deletedAt),
      horseShownOrNone,
      own ? eq(updates.trainerId, own) : undefined,
    );
  }

  // The thing to report, as the reporter sees it, or undefined when they cannot see it or it is the admin's.
  async findTarget(
    member: Member,
    kind: CreateReport['kind'],
    id: string,
  ): Promise<ReportTarget | undefined> {
    if (kind === 'update') {
      const [row] = await this.db
        .select({ trainerId: updates.trainerId, postedBy: updates.postedBy })
        .from(updates)
        .leftJoin(horses, shownHorse)
        .where(and(eq(updates.id, id), this.visibleUpdates(member)));
      return row && { kind, ...row };
    }
    if (kind === 'comment') {
      const [row] = await this.db
        .select({ authorId: updateComments.profileId })
        .from(updateComments)
        .innerJoin(updates, eq(updates.id, updateComments.updateId))
        .leftJoin(horses, shownHorse)
        .innerJoin(profiles, eq(profiles.id, updateComments.profileId))
        .leftJoin(parentComment, eq(parentComment.id, updateComments.parentId))
        .where(
          and(
            eq(updateComments.id, id),
            isNull(updateComments.deletedAt),
            // A reply under a removed comment is gone from every read (decision 0086).
            isNull(parentComment.deletedAt),
            ne(profiles.role, 'system_admin'),
            this.visibleUpdates(member),
          ),
        );
      return row && { kind, ...row };
    }
    // A trainer sees no other trainer's account (R3); a removed account is gone from the members' area.
    const [row] = await this.db
      .select({ profileId: profiles.id })
      .from(profiles)
      .where(
        and(
          eq(profiles.id, id),
          ne(profiles.status, 'removed'),
          inArray(profiles.role, [...REPORTABLE_ROLES]),
          member.role === 'trainer'
            ? or(ne(profiles.role, 'trainer'), eq(profiles.id, member.id))
            : undefined,
        ),
      );
    return row && { kind, ...row };
  }

  // The report and every admin's notification are saved together, or not at all. The open-report
  // unique index decides "already reported", so two requests at once cannot both pass.
  async create(member: Member, input: CreateReport): Promise<CreateResult> {
    try {
      return await this.db.transaction(async (tx) => {
        const [row] = await tx
          .insert(reports)
          .values({
            reporterId: member.id,
            kind: input.kind,
            updateId: input.kind === 'update' ? input.id : null,
            commentId: input.kind === 'comment' ? input.id : null,
            profileId: input.kind === 'member' ? input.id : null,
            reason: input.reason,
            details: input.details ?? null,
          })
          .returning({ id: reports.id });
        await notifyAdmins(tx, {
          kind: 'newReport',
          reportId: row!.id,
          actorId: member.id,
        });
        return { id: row!.id };
      });
    } catch (error) {
      if (
        pgErrorCode(error) === UNIQUE_VIOLATION &&
        pgConstraint(error) === 'reports_open_once_key'
      )
        return 'already-reported';
      throw error;
    }
  }

  // Open reports first, newest first, then closed ones, most recently closed first (decision 0075).
  // Only the admin calls this, so the reporter's name never reaches anyone else.
  list(page: ReportsPage) {
    const cursor = readReportsCursor(page.after);
    const closedBefore = (id: string) => {
      const closedAt = this.db
        .select({ at: reports.closedAt })
        .from(reports)
        .where(eq(reports.id, id));
      return sql`(${reports.closedAt}, ${reports.id}) < ((${closedAt}), ${id}::uuid)`;
    };
    return this.db
      .select({
        id: reports.id,
        kind: reports.kind,
        reason: reports.reason,
        details: reports.details,
        createdAt: reports.createdAt,
        state: reports.state,
        action: reports.action,
        closedAt: reports.closedAt,
        reporterId: reporter.id,
        reporterName: reporter.fullName,
        updateId: updates.id,
        updateHiddenAt: updates.deletedAt,
        trainerId: updateTrainer.id,
        trainerName: updateTrainer.fullName,
        horseId: horses.id,
        horseName: horses.name,
        commentId: updateComments.id,
        commentUpdateId: updateComments.updateId,
        commentBody: updateComments.body,
        commentHiddenAt: updateComments.deletedAt,
        commentAuthorId: commentAuthor.id,
        commentAuthorName: commentAuthor.fullName,
        accountId: reportedAccount.id,
        accountName: reportedAccount.fullName,
        accountRole: reportedAccount.role,
        accountStatus: reportedAccount.status,
        closerId: closer.id,
        closerName: closer.fullName,
      })
      .from(reports)
      .innerJoin(reporter, eq(reporter.id, reports.reporterId))
      .leftJoin(updates, eq(updates.id, reports.updateId))
      .leftJoin(updateTrainer, eq(updateTrainer.id, updates.trainerId))
      .leftJoin(horses, eq(horses.id, updates.horseId))
      .leftJoin(updateComments, eq(updateComments.id, reports.commentId))
      .leftJoin(commentAuthor, eq(commentAuthor.id, updateComments.profileId))
      .leftJoin(reportedAccount, eq(reportedAccount.id, reports.profileId))
      .leftJoin(closer, eq(closer.id, reports.closedBy))
      .where(
        cursor?.state === 'open'
          ? or(
              and(eq(reports.state, 'open'), lt(reports.id, cursor.id)),
              eq(reports.state, 'closed'),
            )
          : cursor?.state === 'closed'
            ? and(eq(reports.state, 'closed'), closedBefore(cursor.id))
            : undefined,
      )
      .orderBy(
        desc(sql`${reports.state} = 'open'`),
        desc(reports.closedAt),
        desc(reports.id),
      )
      .limit(page.limit + 1);
  }

  async openCount(): Promise<number> {
    const open = this.db
      .select({ id: reports.id })
      .from(reports)
      .where(eq(reports.state, 'open'))
      .limit(OPEN_REPORTS_COUNT_CAP)
      .as('open');
    const [row] = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(open);
    return row!.count;
  }

  // The report, what it is about, and who is behind that thing, with their role for the access check.
  async findToClose(id: string) {
    const [row] = await this.db
      .select({
        id: reports.id,
        kind: reports.kind,
        state: reports.state,
        updateId: reports.updateId,
        commentId: reports.commentId,
        profileId: reports.profileId,
        authorId,
        authorRole: author.role,
      })
      .from(reports)
      .leftJoin(updates, eq(updates.id, reports.updateId))
      .leftJoin(updateComments, eq(updateComments.id, reports.commentId))
      .leftJoin(author, eq(author.id, authorId))
      .where(eq(reports.id, id));
    return row;
  }

  // The action, the closing and the admin record are saved together, or not at all. Every open report about
  // the same thing is locked in id order, so two closes at once wait for each other instead of deadlocking.
  close(
    adminId: string,
    report: ReportToClose,
    action: ReportAction,
  ): Promise<string[] | 'not-open'> {
    return this.db.transaction(async (tx) => {
      const sameThing =
        report.kind === 'update'
          ? eq(reports.updateId, report.updateId!)
          : report.kind === 'comment'
            ? eq(reports.commentId, report.commentId!)
            : eq(reports.profileId, report.profileId!);
      const open = await tx
        .select({ id: reports.id })
        .from(reports)
        .where(
          and(
            sameThing,
            eq(reports.kind, report.kind),
            eq(reports.state, 'open'),
          ),
        )
        .orderBy(asc(reports.id))
        .for('update');
      if (!open.some((row) => row.id === report.id)) return 'not-open';

      // Already hidden or already removed counts as done: the admin may have acted before reading the report.
      if (action === 'remove_content' && report.kind === 'update')
        await hideUpdate(tx, adminId, report.updateId!);
      if (action === 'remove_content' && report.kind === 'comment')
        await hideComment(tx, adminId, report.commentId!);
      if (action === 'remove_access')
        await removeAccess(tx, adminId, report.authorId);

      const closed = await tx
        .update(reports)
        .set({
          state: 'closed',
          action,
          closedBy: adminId,
          closedAt: sql`now()`,
        })
        .where(
          inArray(
            reports.id,
            open.map((row) => row.id),
          ),
        )
        .returning({ id: reports.id });
      for (const row of closed)
        await recordAudit(tx, {
          actorId: adminId,
          action: 'close_report',
          targetTable: 'reports',
          targetId: row.id,
          details: { kind: report.kind, action },
        });
      return closed.map((row) => row.id).sort();
    });
  }
}
