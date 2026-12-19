import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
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
import {
  MediaStorage,
  NoMediaStorage,
  S3MediaStorage,
} from './media-storage.js';
import { VideoLinks } from './video-links.js';

@Module({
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
    {
      provide: MediaStorage,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => {
        const bucket = config.get('MEDIA_BUCKET', { infer: true });
        return bucket ? new S3MediaStorage(bucket) : new NoMediaStorage();
      },
    },
  ],
})
export class UpdatesModule {}
