import { type FeedPost, postsBy } from '@/features/members/feed-post';
import { UPDATES_PAGE_SIZE } from '@/lib/api/updates';
import { type StableHorse, stableHorsesOf } from '@/lib/data/stable-horses';

/** Whose profile it is: an account (decision 0063), with their photo or else the logo. */
export type ProfileOwner = { id: string; name: string; role: string; photoUrl?: string };

/** What a profile shows: whose it is, their posts (newest first) and their horses. */
export type Profile = {
  owner: ProfileOwner;
  posts: FeedPost[];
  horses: StableHorse[];
};

/**
 * Builds a profile from the updates and the horses our server gave. The cover is the same Al Leith
 * background for everyone (decision 0038), so it is not part of a profile.
 */
export function buildProfile(
  owner: ProfileOwner,
  posts: readonly FeedPost[],
  /** The horses to pick this person's from. */
  allHorses: readonly StableHorse[],
): Profile {
  return {
    owner,
    posts: postsBy(posts, owner.id),
    horses: stableHorsesOf(owner.id, allHorses),
  };
}

/**
 * How many updates to state: "50+" while there are more than the ones loaded, a fact where "50" is not. A
 * list that asks only for its newest page cannot say (`more`), so a full page counts as having more.
 */
export function postCountOf(profile: Profile, more?: boolean) {
  const count = profile.posts.length;
  return { count, atLeast: more ?? count >= UPDATES_PAGE_SIZE };
}

/** Splits the posts into rows of three, so the grid can draw only the rows on screen. */
export function inRowsOf<T>(items: readonly T[], perRow: number): T[][] {
  const rows: T[][] = [];
  for (let start = 0; start < items.length; start += perRow) {
    rows.push(items.slice(start, start + perRow));
  }
  return rows;
}
