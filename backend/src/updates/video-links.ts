import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { sampleClipLink } from './sample-clips.js';

// Test clips play only outside production, and a real upload gets no link until the file storage (S3) exists.
export function signedLink(
  key: string | null,
  nodeEnv: Env['NODE_ENV'],
): string | null {
  if (!key || nodeEnv === 'production') return null;
  return sampleClipLink(key) ?? null;
}

// The one place that turns a stored file name into a link, so short-lived S3 links slot in here later.
@Injectable()
export class VideoLinks {
  constructor(private readonly config: ConfigService<Env, true>) {}

  signedLink(key: string | null): string | null {
    return signedLink(key, this.config.get('NODE_ENV', { infer: true }));
  }
}
