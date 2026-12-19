import { Module } from '@nestjs/common';
import { AdminPolicy } from '../../common/admin.policy.js';
import { StableFactsController } from './stable-facts.controller.js';
import { StableFactsRepository } from './stable-facts.repository.js';
import { StableFactsService } from './stable-facts.service.js';

@Module({
  controllers: [StableFactsController],
  providers: [StableFactsService, StableFactsRepository, AdminPolicy],
})
export class StableFactsModule {}
