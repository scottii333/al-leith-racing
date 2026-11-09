/** One stock video clip used for sample updates, with where it comes from and its licence. */
export type SampleVideo = {
  key: string;
  /** The clip, streamed from Mixkit's own file service (720p, 4 to 8 MB). */
  uri: string;
  /** The clip's page on Mixkit, where its licence is shown. */
  page: string;
};

/**
 * Sample videos for trainers' updates until trainers post their own (decision 0029). Every clip is
 * under the Mixkit Stock Video Free License (commercial use allowed, no attribution needed),
 * checked on each clip's page on 2026-11-09. Clips under Mixkit's Restricted License (personal,
 * non-commercial only) are never used. None of them shows a horse of ours.
 */
export const SAMPLE_VIDEOS: readonly SampleVideo[] = [
  {
    key: 'groom-bridle',
    uri: 'https://assets.mixkit.co/active_storage/video_items/100662/1730329979/100662-video-720.mp4',
    page: 'https://mixkit.co/free-stock-video/groom-adjusting-a-horses-bridle-outdoors-100662/',
  },
  {
    key: 'stable-preparing',
    uri: 'https://assets.mixkit.co/active_storage/video_items/100653/1730328924/100653-video-720.mp4',
    page: 'https://mixkit.co/free-stock-video/horse-being-prepared-in-stable-100653/',
  },
  {
    key: 'stable-close-up',
    uri: 'https://assets.mixkit.co/active_storage/video_items/100645/1730328549/100645-video-720.mp4',
    page: 'https://mixkit.co/free-stock-video/horse-in-a-stable-close-up-100645/',
  },
  {
    key: 'rider-preparing',
    uri: 'https://assets.mixkit.co/active_storage/video_items/100660/1730329895/100660-video-720.mp4',
    page: 'https://mixkit.co/free-stock-video/horse-and-rider-preparing-for-a-ride-100660/',
  },
  {
    key: 'bridle-sunlight',
    uri: 'https://assets.mixkit.co/active_storage/video_items/100658/1730329517/100658-video-720.mp4',
    page: 'https://mixkit.co/free-stock-video/close-up-of-a-horse-with-bridle-in-sunlight-100658/',
  },
  {
    key: 'rider-stable',
    uri: 'https://assets.mixkit.co/active_storage/video_items/100661/1730329930/100661-video-720.mp4',
    page: 'https://mixkit.co/free-stock-video/horse-and-rider-in-stable-setting-100661/',
  },
];
