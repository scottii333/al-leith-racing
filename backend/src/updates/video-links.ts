import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { sampleClipsPlay } from '../config/app-env.js';
import type { Env } from '../config/env.js';
import { isMediaKey } from './media-rules.js';
import { MediaStorage } from '../storage/media-storage.js';
import { sampleClipLink } from './sample-clips.js';

// Test clips play in development and preview, never in production. A real upload gets its link from the file storage (S3).
export function signedLink(
  key: string | null,
  environment: Pick<Env, 'NODE_ENV' | 'APP_ENV'>,
): string | null {
  if (!key || !sampleClipsPlay(environment.NODE_ENV, environment.APP_ENV))
    return null;
  return sampleClipLink(key) ?? null;
}

// The one place that turns a stored file name into a link: a test clip, or a short-lived link for a file in S3.
@Injectable()
export class VideoLinks {
  private readonly logger = new Logger(VideoLinks.name);

  constructor(
    private readonly config: ConfigService<Env, true>,
    private readonly storage: MediaStorage,
  ) {}

  signedLink(key: string | null): string | null {
    return signedLink(key, {
      NODE_ENV: this.config.get('NODE_ENV', { infer: true }),
      APP_ENV: this.config.get('APP_ENV', { infer: true }),
    });
  }

  // One file that cannot get a link is left without one, so a storage problem never hides the whole feed.
  async link(key: string | null): Promise<string | null> {
    if (!key) return null;
    if (!isMediaKey(key)) return this.signedLink(key);
    try {
      return await this.storage.downloadLink(key);
    } catch (error) {
      this.logger.warn(`No link for a file: ${(error as Error).message}`);
      return null;
    }
  }
}
