import { Module } from '@nestjs/common';
import { AdminPolicy } from '../common/admin.policy.js';
import { HorseWinsController } from './horse-wins.controller.js';
import { HorseWinPolicy } from './horse-wins.policy.js';
import { HorseWinsRepository } from './horse-wins.repository.js';
import { HorseWinsService } from './horse-wins.service.js';

@Module({
  controllers: [HorseWinsController],
  providers: [
    AdminPolicy,
    HorseWinsService,
    HorseWinsRepository,
    HorseWinPolicy,
  ],
})
export class HorseWinsModule {}
