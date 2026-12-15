import { type FeedPost, postsBy } from '@/features/members/sample-posts';
import { type StableHorse, stableHorsesOf } from '@/lib/data/stable-horses';
import type { TeamMember } from '@/lib/data/team';

/** Whose profile it is: a trainer on the Team page (the sample updates), or a signed-in account. */
export type ProfileOwner = {
  /** The Team page key or the account id, the same id their updates and horses carry. */
  id: string;
  name: string;
  role: string;
  /** Only a Team page trainer has a photo yet; an account shows initials until issue #199. */
  member?: TeamMember;
};

/** What a profile shows: whose it is, their posts (newest first) and their horses. */
export type Profile = {
  owner: ProfileOwner;
  posts: FeedPost[];
  horses: StableHorse[];
};

/**
 * Builds a profile from the updates and the horses given: the owner's horse lists, or a trainer's own
 * from our server. The cover is the same Al Leith background for everyone (decision 0038), so it is not part
 * of a profile.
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

/** Splits the posts into rows of three, so the grid can draw only the rows on screen. */
export function inRowsOf<T>(items: readonly T[], perRow: number): T[][] {
  const rows: T[][] = [];
  for (let start = 0; start < items.length; start += perRow) {
    rows.push(items.slice(start, start + perRow));
  }
  return rows;
}
