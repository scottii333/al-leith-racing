import { Module } from '@nestjs/common';
import { AdminPolicy } from '../../common/admin.policy.js';
import { PhotosModule } from '../../photos/photos.module.js';
import { TranslationModule } from '../../translation/translation.module.js';
import { ContentWinsController } from './content-wins.controller.js';
import { ContentWinsRepository } from './content-wins.repository.js';
import { ContentWinsService } from './content-wins.service.js';

@Module({
  imports: [PhotosModule, TranslationModule],
  controllers: [ContentWinsController],
  providers: [ContentWinsService, ContentWinsRepository, AdminPolicy],
})
export class ContentWinsModule {}
