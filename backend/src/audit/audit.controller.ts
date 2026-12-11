import { Controller, Get, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { AdminPolicy } from '../common/admin.policy.js';
import { auditPageSchema, type AuditPage } from './audit.schemas.js';
import { AuditService } from './audit.service.js';

// The admin record screen (mobile/docs/admin.md): only the system admin reads it, and nobody can change it.
@Controller('audit-log')
@Can(AdminPolicy, 'manage')
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  list(@Query({ schema: auditPageSchema }) page: AuditPage) {
    return this.audit.list(page);
  }
}
