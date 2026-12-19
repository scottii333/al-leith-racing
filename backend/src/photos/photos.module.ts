import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import {
  MediaStorage,
  NoMediaStorage,
  S3MediaStorage,
} from '../updates/media-storage.js';
import { PhotoFiles } from './photo-files.js';

// File storage is shared by updates, horses and members, so it is set up once here.
@Module({
  providers: [
    PhotoFiles,
    {
      provide: MediaStorage,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => {
        const bucket = config.get('MEDIA_BUCKET', { infer: true });
        return bucket ? new S3MediaStorage(bucket) : new NoMediaStorage();
      },
    },
  ],
  exports: [MediaStorage, PhotoFiles],
})
export class PhotosModule {}
