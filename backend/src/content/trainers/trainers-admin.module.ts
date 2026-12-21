import { Module } from '@nestjs/common';
import { AdminPolicy } from '../../common/admin.policy.js';
import { PhotosModule } from '../../photos/photos.module.js';
import { TranslationModule } from '../../translation/translation.module.js';
import { ContentTrainersController } from './trainers-admin.controller.js';
import { ContentTrainersRepository } from './trainers-admin.repository.js';
import { ContentTrainersService } from './trainers-admin.service.js';

@Module({
  imports: [PhotosModule, TranslationModule],
  controllers: [ContentTrainersController],
  providers: [ContentTrainersService, ContentTrainersRepository, AdminPolicy],
})
export class ContentTrainersModule {}
