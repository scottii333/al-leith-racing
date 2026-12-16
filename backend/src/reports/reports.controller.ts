import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import type { Member } from '../auth/member.js';
import { AdminPolicy } from '../common/admin.policy.js';
import { POSTING_LIMIT } from '../common/rate-limit.js';
import { ReportPolicy } from './reports.policy.js';
import {
  closeReportSchema,
  createReportSchema,
  reportsPageSchema,
  type CloseReport,
  type CreateReport,
  type ReportsPage,
} from './reports.schemas.js';
import { ReportsService } from './reports.service.js';

// Members send reports; only the system admin reads and closes them (decision 0075).
// The answer to a member is only the report's id: the reporter is never told the outcome.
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

  @Get()
  @Can(AdminPolicy, 'manage')
  list(@Query({ schema: reportsPageSchema }) page: ReportsPage) {
    return this.reports.list(page);
  }

  @Get('open-count')
  @Can(AdminPolicy, 'manage')
  openCount() {
    return this.reports.openCount();
  }

  @Post(':id/close')
  @Can(AdminPolicy, 'manage')
  @HttpCode(200)
  close(
    @CurrentUser() member: Member,
    @Param('id', { schema: z.uuid() }) id: string,
    @Body({ schema: closeReportSchema }) body: CloseReport,
  ) {
    return this.reports.close(member, id, body.action);
  }
}
