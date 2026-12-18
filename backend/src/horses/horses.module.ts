import { Module } from '@nestjs/common';
import { AdminPolicy } from '../common/admin.policy.js';
import { HorseRemovalRepository } from './horse-removal.repository.js';
import { HorsesController } from './horses.controller.js';
import { HorsePolicy } from './horses.policy.js';
import { HorsesRepository } from './horses.repository.js';
import { HorsesService } from './horses.service.js';

@Module({
  controllers: [HorsesController],
  providers: [
    HorsesService,
    HorsesRepository,
    HorseRemovalRepository,
    HorsePolicy,
    AdminPolicy,
  ],
})
export class HorsesModule {}
