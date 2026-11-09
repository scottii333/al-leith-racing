import type { ImageSource } from 'expo-image';

import type { TeamMember } from '@/lib/data/team';
import type { Win } from '@/lib/data/wins';

/** One photo or one video in a post. A video's address comes from our server once posting is live. */
export type PostMediaItem = { kind: 'photo'; source: ImageSource } | { kind: 'video'; uri: string };

/** One post in the members' feed: who posted it, which win it is about, and its photos or videos. */
export type FeedPost = {
  key: string;
  author: TeamMember;
  win: Win;
  /** One item, or several that swipe sideways. */
  media: PostMediaItem[];
};

/** The first photo of a post, for small previews (a profile tile, a notification). */
export function firstPhoto(post: FeedPost): ImageSource | undefined {
  const photo = post.media.find((item) => item.kind === 'photo');
  return photo?.kind === 'photo' ? photo.source : undefined;
}

/**
 * Sample posts until members can post for real (that needs our server). Each one is by a real
 * trainer from the team, about a real win of a horse they train, so every word stays true.
 */
export function buildSamplePosts(
  wins: readonly Win[],
  findMember: (key: string) => TeamMember | undefined,
  limit: number,
): FeedPost[] {
  const posts: FeedPost[] = [];
  for (const win of wins) {
    const trainerKey = win.trainers[0];
    const author = trainerKey ? findMember(trainerKey) : undefined;
    if (!author) continue;
    posts.push({
      key: `${author.key}-${win.key}`,
      author,
      win,
      media: (win.newsPhoto ? [win.photo, win.newsPhoto] : [win.photo]).map((source) => ({
        kind: 'photo' as const,
        source,
      })),
    });
    if (posts.length === limit) break;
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
