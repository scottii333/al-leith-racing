import { type FeedPost, postsBy } from '@/features/members/sample-posts';
import type { CommunityPerson } from '@/lib/data/community';
import { type StableHorse, stableHorsesOf } from '@/lib/data/stable-horses';

/** What a profile shows: the person, their posts (newest first) and their horses. */
export type Profile = {
  person: CommunityPerson;
  posts: FeedPost[];
  horses: StableHorse[];
};

/**
 * Builds a profile from the updates and the owner's horse lists; later all of it comes from our
 * server. The cover is the same Al Leith background for everyone (decision 0038), so it is not part
 * of a profile.
 */
export function buildProfile(
  person: CommunityPerson,
  posts: readonly FeedPost[],
  /** Every horse of the stable, including the ones trainers added. */
  allHorses: readonly StableHorse[],
): Profile {
  const key = person.member.key;
  return { person, posts: postsBy(posts, key), horses: stableHorsesOf(key, allHorses) };
}

/** Splits the posts into rows of three, so the grid can draw only the rows on screen. */
export function inRowsOf<T>(items: readonly T[], perRow: number): T[][] {
  const rows: T[][] = [];
  for (let start = 0; start < items.length; start += perRow) {
    rows.push(items.slice(start, start + perRow));
  }
  return rows;
}
