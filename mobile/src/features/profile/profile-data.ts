import { type FeedPost, type PostAuthor, postsBy } from '@/features/members/feed-post';
import type { ServerHorse } from '@/lib/api/horses';
import { type StableHorse, stableHorsesOf } from '@/lib/data/stable-horses';
import type { TeamMember } from '@/lib/data/team';

/** Whose profile it is: a trainer on the Team page, or an account (whose updates come from our server). */
export type ProfileOwner = {
  /** The Team page key or the account id; only an account id carries updates (decision 0063). */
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

/**
 * A trainer account by its id: from the updates they posted, else from the horses they train. Our
 * server sends only what the person may see, so an account found nowhere is "not found".
 */
export function findAccount(
  id: string,
  posts: readonly FeedPost[] | undefined,
  horses: readonly ServerHorse[] | undefined,
): PostAuthor | undefined {
  const posted = posts?.find((post) => post.author.id === id)?.author;
  return posted ?? horses?.flatMap((horse) => horse.trainers).find((trainer) => trainer.id === id);
}

/** Splits the posts into rows of three, so the grid can draw only the rows on screen. */
export function inRowsOf<T>(items: readonly T[], perRow: number): T[][] {
  const rows: T[][] = [];
  for (let start = 0; start < items.length; start += perRow) {
    rows.push(items.slice(start, start + perRow));
  }
  return rows;
}
