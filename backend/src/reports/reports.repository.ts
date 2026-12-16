import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, inArray, isNull, ne, or } from 'drizzle-orm';
import { ownTrainerOnly, type Member } from '../auth/member.js';
import type { Database } from '../database/database.js';
import {
  pgConstraint,
  pgErrorCode,
  UNIQUE_VIOLATION,
} from '../database/errors.js';
import {
  profiles,
  reports,
  updateComments,
  updates,
} from '../database/schema/index.js';
import { notifyAdmins } from '../notifications/notifications.repository.js';
import type { ReportTarget } from './reports.policy.js';
import type { CreateReport } from './reports.schemas.js';

export type CreateResult = { id: string } | 'already-reported';

// Only the system admin handles reports, so the admin's comments and account cannot be reported (decision 0075).
// A report about the admin would reach the very person it is about, and show who sent it.
const REPORTABLE_ROLES = ['trainer', 'owner'] as const;

@Injectable()
export class ReportsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  // R3 in the query, as on the update's own page: another trainer's or a removed update is simply not found.
  private visibleUpdates(member: Member) {
    const own = ownTrainerOnly(member);
    return and(
      isNull(updates.deletedAt),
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
        .where(and(eq(updates.id, id), this.visibleUpdates(member)));
      return row && { kind, ...row };
    }
    if (kind === 'comment') {
      const [row] = await this.db
        .select({ authorId: updateComments.profileId })
        .from(updateComments)
        .innerJoin(updates, eq(updates.id, updateComments.updateId))
        .innerJoin(profiles, eq(profiles.id, updateComments.profileId))
        .where(
          and(
            eq(updateComments.id, id),
            isNull(updateComments.deletedAt),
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
}
