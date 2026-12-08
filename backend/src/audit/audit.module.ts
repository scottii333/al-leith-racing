import { Module } from '@nestjs/common';
import { AdminPolicy } from '../common/admin.policy.js';
import { AuditController } from './audit.controller.js';
import { AuditRepository } from './audit.repository.js';
import { AuditService } from './audit.service.js';

@Module({
  controllers: [AuditController],
  providers: [AuditService, AuditRepository, AdminPolicy],
})
export class AuditModule {}
