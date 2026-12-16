import { Body, Controller, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Throttle } from '@nestjs/throttler';
import type { Member } from '../auth/member.js';
import { POSTING_LIMIT } from '../common/rate-limit.js';
import { ReportPolicy } from './reports.policy.js';
import { createReportSchema, type CreateReport } from './reports.schemas.js';
import { ReportsService } from './reports.service.js';

// The answer is only the report's id: the reporter is never told the outcome (decision 0075).
@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Throttle(POSTING_LIMIT)
  @Post()
  @Can(ReportPolicy, 'create')
  create(
    @CurrentUser() member: Member,
    @Body({ schema: createReportSchema }) body: CreateReport,
  ) {
    return this.reports.create(member, body);
  }
}
