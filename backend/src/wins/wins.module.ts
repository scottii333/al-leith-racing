import { Module } from '@nestjs/common';
import { AdminPolicy } from '../common/admin.policy.js';
import { WinsController } from './wins.controller.js';
import { WinsRepository } from './wins.repository.js';
import { WinsService } from './wins.service.js';

@Module({
  controllers: [WinsController],
  providers: [WinsService, WinsRepository, AdminPolicy],
})
export class WinsModule {}
