// The six free Mixkit clips the phone app already shows as samples (mobile/src/lib/data/sample-videos.ts).
// All under the Mixkit Stock Video Free License, checked 2026-11-09.
const MIXKIT = 'https://assets.mixkit.co/active_storage/video_items';

export const SAMPLE_CLIPS = [
  {
    clip: 'groom-bridle',
    seconds: 20,
    url: `${MIXKIT}/100662/1730329979/100662-video-720.mp4`,
    posterUrl: `${MIXKIT}/100662/1730329979/100662-video-thumb-720-0.jpg`,
  },
  {
    clip: 'stable-preparing',
    seconds: 22,
    url: `${MIXKIT}/100653/1730328924/100653-video-720.mp4`,
    posterUrl: `${MIXKIT}/100653/1730328924/100653-video-thumb-720-0.jpg`,
  },
  {
    clip: 'stable-close-up',
    seconds: 15,
    url: `${MIXKIT}/100645/1730328549/100645-video-720.mp4`,
    posterUrl: `${MIXKIT}/100645/1730328549/100645-video-thumb-720-0.jpg`,
  },
  {
    clip: 'rider-preparing',
    seconds: 11,
    url: `${MIXKIT}/100660/1730329895/100660-video-720.mp4`,
    posterUrl: `${MIXKIT}/100660/1730329895/100660-video-thumb-720-0.jpg`,
  },
  {
    clip: 'bridle-sunlight',
    seconds: 16,
    url: `${MIXKIT}/100658/1730329517/100658-video-720.mp4`,
    posterUrl: `${MIXKIT}/100658/1730329517/100658-video-thumb-720-0.jpg`,
  },
  {
    clip: 'rider-stable',
    seconds: 11,
    url: `${MIXKIT}/100661/1730329930/100661-video-720.mp4`,
    posterUrl: `${MIXKIT}/100661/1730329930/100661-video-thumb-720-0.jpg`,
  },
] as const;

// "sample:" can never be a file our server stores, so the play-link step can tell a test clip from a real upload.
export const sampleVideoKey = (clip: string) => `sample:${clip}.mp4`;
export const samplePosterKey = (clip: string) => `sample:${clip}.jpg`;

// Matched against the exact keys above, so a made-up key such as "sample:../x" finds nothing.
export function sampleClipLink(key: string): string | undefined {
  for (const { clip, url, posterUrl } of SAMPLE_CLIPS) {
    if (key === sampleVideoKey(clip)) return url;
    if (key === samplePosterKey(clip)) return posterUrl;
  }
  return undefined;
}
