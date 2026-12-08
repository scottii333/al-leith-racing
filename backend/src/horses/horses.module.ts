import { Module } from '@nestjs/common';
import { HorsesController } from './horses.controller.js';
import { HorsePolicy } from './horses.policy.js';
import { HorsesRepository } from './horses.repository.js';
import { HorsesService } from './horses.service.js';

@Module({
  controllers: [HorsesController],
  providers: [HorsesService, HorsesRepository, HorsePolicy],
})
export class HorsesModule {}
