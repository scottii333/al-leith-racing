import { Module } from '@nestjs/common';
import { AdminPolicy } from '../common/admin.policy.js';
import { RaceEntriesController } from './race-entries.controller.js';
import { RaceEntryPolicy } from './race-entries.policy.js';
import { RaceEntriesRepository } from './race-entries.repository.js';
import { RaceEntriesService } from './race-entries.service.js';

@Module({
  controllers: [RaceEntriesController],
  providers: [
    AdminPolicy,
    RaceEntriesService,
    RaceEntriesRepository,
    RaceEntryPolicy,
  ],
})
export class RaceEntriesModule {}
