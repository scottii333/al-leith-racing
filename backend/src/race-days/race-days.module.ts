import { Module } from '@nestjs/common';
import { AdminPolicy } from '../common/admin.policy.js';
import { RaceDaysController } from './race-days.controller.js';
import { RaceDaysRepository } from './race-days.repository.js';
import { RaceDaysService } from './race-days.service.js';

@Module({
  controllers: [RaceDaysController],
  providers: [RaceDaysService, RaceDaysRepository, AdminPolicy],
})
export class RaceDaysModule {}
