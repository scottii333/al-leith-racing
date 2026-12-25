import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import {
  MediaStorage,
  NoMediaStorage,
  S3MediaStorage,
} from '../storage/media-storage.js';
import { DailyUploadsRepository } from './daily-uploads.repository.js';
import { PhotoFiles } from './photo-files.js';
import { UploadLinks } from './upload-links.js';

// File storage is shared by updates, horses and members, so it is set up once here.
@Module({
  providers: [
    PhotoFiles,
    UploadLinks,
    DailyUploadsRepository,
    {
      provide: MediaStorage,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => {
        const bucket = config.get('MEDIA_BUCKET', { infer: true });
        return bucket ? new S3MediaStorage(bucket) : new NoMediaStorage();
      },
    },
  ],
  exports: [MediaStorage, PhotoFiles, UploadLinks],
})
export class PhotosModule {}
