import { Module } from '@nestjs/common';
import { UpdateCommentsController } from './update-comments.controller.js';
import { UpdateCommentsRepository } from './update-comments.repository.js';
import { UpdateCommentsService } from './update-comments.service.js';
import { UpdatesController } from './updates.controller.js';
import { UpdateCommentPolicy, UpdatePolicy } from './updates.policy.js';
import { UpdatesRepository } from './updates.repository.js';
import { UpdatesService } from './updates.service.js';

@Module({
  controllers: [UpdatesController, UpdateCommentsController],
  providers: [
    UpdatesService,
    UpdatesRepository,
    UpdateCommentsService,
    UpdateCommentsRepository,
    UpdatePolicy,
    UpdateCommentPolicy,
  ],
})
export class UpdatesModule {}
