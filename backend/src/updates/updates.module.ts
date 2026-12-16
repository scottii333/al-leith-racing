import { Module } from '@nestjs/common';
import { AdminPolicy } from '../common/admin.policy.js';
import { UpdateCommentsController } from './update-comments.controller.js';
import { UpdateCommentsRepository } from './update-comments.repository.js';
import { UpdateCommentsService } from './update-comments.service.js';
import { UpdatesController } from './updates.controller.js';
import { UpdateCommentPolicy, UpdatePolicy } from './updates.policy.js';
import { UpdatesRepository } from './updates.repository.js';
import { UpdatesService } from './updates.service.js';
import { VideoLinks } from './video-links.js';

@Module({
  controllers: [UpdatesController, UpdateCommentsController],
  providers: [
    AdminPolicy,
    UpdatesService,
    UpdatesRepository,
    UpdateCommentsService,
    UpdateCommentsRepository,
    UpdatePolicy,
    UpdateCommentPolicy,
    VideoLinks,
  ],
})
export class UpdatesModule {}
