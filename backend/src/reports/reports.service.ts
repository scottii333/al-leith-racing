import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthorizationService } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';
import { ReportPolicy } from './reports.policy.js';
import { ReportsRepository } from './reports.repository.js';
import type { CreateReport } from './reports.schemas.js';

const NOT_FOUND = {
  update: 'Update not found',
  comment: 'Comment not found',
  member: 'Account not found',
} as const;

@Injectable()
export class ReportsService {
  constructor(
    private readonly reports: ReportsRepository,
    private readonly authorization: AuthorizationService,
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
}
