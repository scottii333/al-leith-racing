import { Module } from '@nestjs/common';
import { AdminPolicy } from '../common/admin.policy.js';
import { ProfilesModule } from '../profiles/profiles.module.js';
import { ProfilePolicy } from '../profiles/profiles.policy.js';
import { PushSenderModule } from '../push-sender/push-sender.module.js';
import { ReportsController } from './reports.controller.js';
import { ReportPolicy } from './reports.policy.js';
import { ReportsRepository } from './reports.repository.js';
import { ReportsService } from './reports.service.js';

@Module({
  imports: [ProfilesModule, PushSenderModule],
  controllers: [ReportsController],
  providers: [
    ReportsService,
    ReportsRepository,
    ReportPolicy,
    AdminPolicy,
    ProfilePolicy,
  ],
})
export class ReportsModule {}
