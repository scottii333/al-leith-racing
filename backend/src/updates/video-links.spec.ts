import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import {
  SAMPLE_CLIPS,
  samplePosterKey,
  sampleVideoKey,
} from './sample-clips.js';
import { NoMediaStorage } from '../storage/media-storage.js';
import { signedLink, VideoLinks } from './video-links.js';

const clip = SAMPLE_CLIPS[0];
const place = (
  NODE_ENV: Env['NODE_ENV'],
  APP_ENV?: Env['APP_ENV'],
): Pick<Env, 'NODE_ENV' | 'APP_ENV'> => ({ NODE_ENV, APP_ENV });

describe('signedLink', () => {
  it('gives the Mixkit clip and its still for a test clip outside production', () => {
    expect(signedLink(sampleVideoKey(clip.clip), place('development'))).toBe(
      clip.url,
    );
    expect(signedLink(samplePosterKey(clip.clip), place('development'))).toBe(
      clip.posterUrl,
    );
    expect(signedLink(sampleVideoKey(clip.clip), place('test'))).toBe(clip.url);
  });

  it('never plays a test clip in production', () => {
    const live = place('production', 'production');
    expect(signedLink(sampleVideoKey(clip.clip), live)).toBeNull();
    expect(signedLink(samplePosterKey(clip.clip), live)).toBeNull();
  });

  it('plays a test clip in preview, which is deployed but not live', () => {
    expect(
      signedLink(sampleVideoKey(clip.clip), place('production', 'preview')),
    ).toBe(clip.url);
  });

  it('plays nothing when a deployed server forgot to say which place it is', () => {
    expect(
      signedLink(sampleVideoKey(clip.clip), place('production')),
    ).toBeNull();
  });

  it('gives nothing for an unknown or made-up test clip', () => {
    expect(
      signedLink('sample:no-such-clip.mp4', place('development')),
    ).toBeNull();
    expect(signedLink('sample:../x', place('development'))).toBeNull();
    expect(signedLink(`sample:${clip.clip}`, place('development'))).toBeNull();
    expect(
      signedLink(`sample:${clip.clip}.mp4/../x`, place('development')),
    ).toBeNull();
  });

  it('gives nothing yet for a real upload or a missing still', () => {
    expect(signedLink('updates/abc/1.mp4', place('development'))).toBeNull();
    expect(signedLink(clip.url, place('development'))).toBeNull();
    expect(signedLink(null, place('development'))).toBeNull();
  });
});

describe('VideoLinks', () => {
  const links = (nodeEnv: Env['NODE_ENV'], appEnv?: Env['APP_ENV']) =>
    new VideoLinks(
      {
        get: (key: string) => (key === 'NODE_ENV' ? nodeEnv : appEnv),
      } as unknown as ConfigService<Env, true>,
      new NoMediaStorage(),
    );

  it('reads the setting the server started with', () => {
    expect(links('development').signedLink(sampleVideoKey(clip.clip))).toBe(
      clip.url,
    );
    expect(
      links('production', 'production').signedLink(sampleVideoKey(clip.clip)),
    ).toBeNull();
    expect(
      links('production', 'preview').signedLink(sampleVideoKey(clip.clip)),
    ).toBe(clip.url);
  });
});
