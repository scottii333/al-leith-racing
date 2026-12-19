import { Module } from '@nestjs/common';
import { AdminPolicy } from '../common/admin.policy.js';
import { UpdateCommentsController } from './update-comments.controller.js';
import { UpdateCommentsRepository } from './update-comments.repository.js';
import { UpdateCommentsService } from './update-comments.service.js';
import { UpdatesController } from './updates.controller.js';
import { UpdateCommentPolicy, UpdatePolicy } from './updates.policy.js';
import { UpdatesRepository } from './updates.repository.js';
import { UpdateEditsRepository } from './update-edits.repository.js';
import { UpdateEditsService } from './update-edits.service.js';
import { UpdatesService } from './updates.service.js';
import { PhotosModule } from '../photos/photos.module.js';
import { VideoLinks } from './video-links.js';

@Module({
  imports: [PhotosModule],
  controllers: [UpdatesController, UpdateCommentsController],
  providers: [
    AdminPolicy,
    UpdatesService,
    UpdatesRepository,
    UpdateEditsService,
    UpdateEditsRepository,
    UpdateCommentsService,
    UpdateCommentsRepository,
    UpdatePolicy,
    UpdateCommentPolicy,
    VideoLinks,
  ],
})
export class UpdatesModule {}
