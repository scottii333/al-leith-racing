import type { ImageSource } from 'expo-image';

import type { TeamMember } from '@/lib/data/team';
import type { Win } from '@/lib/data/wins';

/** One post in the members' feed: who posted it, which win it is about, and its photos. */
export type FeedPost = {
  key: string;
  author: TeamMember;
  win: Win;
  /** One photo, or several that swipe sideways. */
  media: ImageSource[];
};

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
      media: win.newsPhoto ? [win.photo, win.newsPhoto] : [win.photo],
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
