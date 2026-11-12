import type { ImageSource } from 'expo-image';

import { type FeedPost, postsBy } from '@/features/members/sample-posts';
import type { CommunityPerson } from '@/lib/data/community';
import { type StableHorse, stableHorsesOf } from '@/lib/data/stable-horses';
import type { Win } from '@/lib/data/wins';

/** What a profile shows: the person, their posts (newest first), their horses and the cover photo. */
export type Profile = {
  person: CommunityPerson;
  posts: FeedPost[];
  horses: StableHorse[];
  /** The newest post's photo. Nothing when they have not posted: the cover stays plain. */
  cover?: ImageSource;
};

/**
 * Builds a profile from the updates and the owner's horse lists. The cover is the newest win of a
 * horse this person trains. Later all of it comes from our server, and the cover is the one they chose.
 */
export function buildProfile(
  person: CommunityPerson,
  posts: readonly FeedPost[],
  wins: readonly Win[],
  /** Every horse of the stable, including the ones trainers added. */
  allHorses: readonly StableHorse[],
): Profile {
  const key = person.member.key;
  const newest = wins.find((win) => win.trainers.includes(key));
  return {
    person,
    posts: postsBy(posts, key),
    horses: stableHorsesOf(key, allHorses),
    cover: newest ? (newest.newsPhoto ?? newest.photo) : undefined,
  };
}
