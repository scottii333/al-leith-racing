import { Module } from '@nestjs/common';
import { AdminPolicy } from '../../common/admin.policy.js';
import { ContentHorsesController } from './content-horses.controller.js';
import { ContentHorsesRepository } from './content-horses.repository.js';
import { ContentHorsesService } from './content-horses.service.js';

@Module({
  controllers: [ContentHorsesController],
  providers: [ContentHorsesService, ContentHorsesRepository, AdminPolicy],
})
export class ContentHorsesModule {}
