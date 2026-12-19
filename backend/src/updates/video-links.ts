import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { isMediaKey } from './media-rules.js';
import { MediaStorage } from './media-storage.js';
import { sampleClipLink } from './sample-clips.js';

// Test clips play only outside production, and a real upload gets no link until the file storage (S3) exists.
export function signedLink(
  key: string | null,
  nodeEnv: Env['NODE_ENV'],
): string | null {
  if (!key || nodeEnv === 'production') return null;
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
    return signedLink(key, this.config.get('NODE_ENV', { infer: true }));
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
