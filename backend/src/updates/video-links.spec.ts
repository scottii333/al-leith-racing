import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import {
  SAMPLE_CLIPS,
  samplePosterKey,
  sampleVideoKey,
} from './sample-clips.js';
import { NoMediaStorage } from './media-storage.js';
import { signedLink, VideoLinks } from './video-links.js';

const clip = SAMPLE_CLIPS[0];

describe('signedLink', () => {
  it('gives the Mixkit clip and its still for a test clip outside production', () => {
    expect(signedLink(sampleVideoKey(clip.clip), 'development')).toBe(clip.url);
    expect(signedLink(samplePosterKey(clip.clip), 'development')).toBe(
      clip.posterUrl,
    );
    expect(signedLink(sampleVideoKey(clip.clip), 'test')).toBe(clip.url);
  });

  it('never plays a test clip in production', () => {
    expect(signedLink(sampleVideoKey(clip.clip), 'production')).toBeNull();
    expect(signedLink(samplePosterKey(clip.clip), 'production')).toBeNull();
  });

  it('gives nothing for an unknown or made-up test clip', () => {
    expect(signedLink('sample:no-such-clip.mp4', 'development')).toBeNull();
    expect(signedLink('sample:../x', 'development')).toBeNull();
    expect(signedLink(`sample:${clip.clip}`, 'development')).toBeNull();
    expect(
      signedLink(`sample:${clip.clip}.mp4/../x`, 'development'),
    ).toBeNull();
  });

  it('gives nothing yet for a real upload or a missing still', () => {
    expect(signedLink('updates/abc/1.mp4', 'development')).toBeNull();
    expect(signedLink(clip.url, 'development')).toBeNull();
    expect(signedLink(null, 'development')).toBeNull();
  });
});

describe('VideoLinks', () => {
  const links = (nodeEnv: Env['NODE_ENV']) =>
    new VideoLinks(
      { get: () => nodeEnv } as unknown as ConfigService<Env, true>,
      new NoMediaStorage(),
    );

  it('reads the setting the server started with', () => {
    expect(links('development').signedLink(sampleVideoKey(clip.clip))).toBe(
      clip.url,
    );
    expect(
      links('production').signedLink(sampleVideoKey(clip.clip)),
    ).toBeNull();
  });
});
