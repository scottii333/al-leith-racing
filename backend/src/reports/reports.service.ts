import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthorizationService } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';
import { toPage } from '../common/paging.js';
import { MemberAccounts } from '../profiles/member-accounts.js';
import { ProfilePolicy } from '../profiles/profiles.policy.js';
import { PushSender } from '../push-sender/push-sender.js';
import { ReportPolicy } from './reports.policy.js';
import { ReportsRepository } from './reports.repository.js';
import type {
  CreateReport,
  ReportAction,
  ReportsPage,
} from './reports.schemas.js';

const NOT_FOUND = {
  update: 'Update not found',
  comment: 'Comment not found',
  member: 'Account not found',
} as const;

type ReportRow = Awaited<ReturnType<ReportsRepository['list']>>[number];

// The database check reports_kind_target makes sure the joined columns of the report's kind are there.
function targetOf(row: ReportRow) {
  switch (row.kind) {
    case 'update':
      return {
        id: row.updateId!,
        trainer: { id: row.trainerId!, fullName: row.trainerName! },
        horse: { id: row.horseId!, name: row.horseName! },
        hidden: row.updateHiddenAt !== null,
      };
    case 'comment':
      return {
        id: row.commentId!,
        updateId: row.commentUpdateId!,
        author: { id: row.commentAuthorId!, fullName: row.commentAuthorName! },
        body: row.commentBody!,
        hidden: row.commentHiddenAt !== null,
      };
    default:
      return {
        id: row.accountId!,
        fullName: row.accountName!,
        role: row.accountRole!,
        status: row.accountStatus!,
      };
  }
}

function toItem(row: ReportRow) {
  return {
    id: row.id,
    kind: row.kind,
    reason: row.reason,
    details: row.details,
    createdAt: row.createdAt,
    state: row.state,
    reporter: { id: row.reporterId, fullName: row.reporterName },
    target: targetOf(row),
    closed:
      row.state === 'closed'
        ? {
            action: row.action!,
            by: { id: row.closerId!, fullName: row.closerName! },
            at: row.closedAt!,
          }
        : null,
  };
}

@Injectable()
export class ReportsService {
  constructor(
    private readonly reports: ReportsRepository,
    private readonly authorization: AuthorizationService,
    private readonly accounts: MemberAccounts,
    private readonly push: PushSender,
  ) {}

  // Found first, so a thing the member may not see answers "not found" before "not allowed" (R3).
  async create(member: Member, input: CreateReport) {
    const target = await this.reports.findTarget(member, input.kind, input.id);
    if (!target) throw new NotFoundException(NOT_FOUND[input.kind]);
    await this.authorization.authorize(ReportPolicy, 'report', member, target);
    const saved = await this.reports.create(member, input);
    if (saved === 'already-reported')
      throw new ConflictException('Already reported');
    return saved;
  }

  async list(page: ReportsPage) {
    const rows = await this.reports.list(page);
    const { items, next } = toPage(
      rows,
      page.limit,
      (last) => `${last.state}_${last.id}`,
    );
    return { items: items.map(toItem), next };
  }

  async openCount() {
    return { count: await this.reports.openCount() };
  }

  // Nobody is told: not the reporter, and not the member the report is about (decision 0075).
  async close(admin: Member, id: string, action: ReportAction) {
    const report = await this.reports.findToClose(id);
    if (!report) throw new NotFoundException('Report not found');
    if (report.state !== 'open')
      throw new ConflictException('Report already closed');
    if (action === 'remove_content' && report.kind === 'member')
      throw new BadRequestException(
        'Only an update or a comment can be removed',
      );
    // The same rule as Remove access on the Members screen: never the admin's own or another admin's account.
    if (action === 'remove_access')
      await this.authorization.authorize(ProfilePolicy, 'manage', admin, {
        id: report.authorId,
        role: report.authorRole ?? '',
      });
    const closed = await this.reports.close(admin.id, report, action);
    if (closed === 'not-open')
      throw new ConflictException('Report already closed');
    // After the commit and never failing it: our database refuses the person even if Cognito is down.
    if (closed.removed)
      await Promise.all([
        this.accounts.endAccess(closed.removed.cognitoId),
        this.push.forgetAll(closed.removed.phones),
      ]);
    return { closed: closed.ids };
  }
}
