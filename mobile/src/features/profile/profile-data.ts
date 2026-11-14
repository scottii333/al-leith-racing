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
 * Builds a profile from the updates and the owner's horse lists. The cover is the same Al Leith
 * background for everyone (decision 0038), so it is not part of a profile. Later all of it comes
 * from our server.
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
