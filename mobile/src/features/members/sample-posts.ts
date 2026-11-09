import type { ImageSource } from 'expo-image';

import type { SampleVideo } from '@/lib/data/sample-videos';
import { horseKey, splitName } from '@/lib/data/stable-horses';
import type { TeamMember } from '@/lib/data/team';

/** One photo or one video in a post. A video's address comes from our server once posting is live. */
export type PostMediaItem =
  | { kind: 'photo'; source: ImageSource }
  /** A video, with a still to show before it plays and its length in seconds when known. */
  | { kind: 'video'; uri: string; poster?: string; seconds?: number };

/**
 * One update in the members' feed: the trainer who posted it, which of their horses it is about,
 * and its videos. Updates are videos only (decision 0027).
 */
export type FeedPost = {
  key: string;
  author: TeamMember;
  /** The horse's name as the owner's list writes it, without the country it was bred in. */
  horse: string;
  /** True for the sample updates shown until trainers post their own. */
  sample: boolean;
  /** One item, or several that swipe sideways. */
  media: PostMediaItem[];
};

/** The first photo of a post, for small previews (a profile tile, a notification). */
export function firstPhoto(post: FeedPost): ImageSource | undefined {
  const photo = post.media.find((item) => item.kind === 'photo');
  return photo?.kind === 'photo' ? photo.source : undefined;
}

type SampleSources = {
  team: readonly TeamMember[];
  /** The horses a trainer has, from the owner's lists. */
  horsesOf: (trainer: TeamMember['key']) => readonly string[];
  videos: readonly SampleVideo[];
  /** How many sample updates each trainer gets (one per horse, at most). */
  perTrainer: number;
};

/**
 * Sample updates until trainers post for real (that needs our server): every trainer on the team
 * gets a few, each about one of their own horses, with a licensed stock video marked as a sample.
 * Trainers take turns, so the feed is not one trainer after another.
 */
export function buildSampleUpdates({
  team,
  horsesOf,
  videos,
  perTrainer,
}: SampleSources): FeedPost[] {
  const posts: FeedPost[] = [];
  let clip = 0;
  for (let round = 0; round < perTrainer; round += 1) {
    for (const author of team) {
      const listed = horsesOf(author.key)[round];
      const video = videos.length ? videos[clip % videos.length] : undefined;
      if (!listed || !video) continue;
      clip += 1;
      const horse = splitName(listed).name;
      posts.push({
        key: `${author.key}-${horseKey(horse)}`,
        author,
        horse,
        sample: true,
        media: [{ kind: 'video', uri: video.uri, poster: video.poster, seconds: video.seconds }],
      });
    }
  }
  return posts;
}

/** Which photo is showing after a sideways swipe, kept inside the list of photos. */
export function photoIndex(offset: number, width: number, count: number): number {
  if (width <= 0 || count <= 0) return 0;
  return Math.min(count - 1, Math.max(0, Math.round(offset / width)));
}

/**
 * One post by its key, or nothing. The key comes from a link (untrusted), so only a key that is
 * really in the list finds a post.
 */
export function findPost(
  posts: readonly FeedPost[],
  key: string | string[] | undefined,
): FeedPost | undefined {
  if (typeof key !== 'string') return undefined;
  return posts.find((post) => post.key === key);
}

/** Only the posts one trainer made, newest first as given. A trainer's Updates shows just these. */
export function postsBy(posts: readonly FeedPost[], trainerKey: string): FeedPost[] {
  return posts.filter((post) => post.author.key === trainerKey);
}
