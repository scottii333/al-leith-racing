import type { ImageSource } from 'expo-image';

import { buildSamplePosts, type FeedPost } from '@/features/members/sample-posts';
import type { CommunityPerson } from '@/lib/data/community';
import { type StableHorse, stableHorsesOf } from '@/lib/data/stable-horses';
import type { TeamMember } from '@/lib/data/team';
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
 * Builds a profile from the sample posts and the owner's horse lists. Later all of it comes from
 * our server, and the cover is the one the member chose.
 */
export function buildProfile(
  person: CommunityPerson,
  wins: readonly Win[],
  findMember: (key: string) => TeamMember | undefined,
): Profile {
  const posts = buildSamplePosts(wins, findMember, wins.length).filter(
    (post) => post.author.key === person.member.key,
  );
  const newest = posts[0]?.win;
  return {
    person,
    posts,
    horses: stableHorsesOf(person.member.key),
    cover: newest ? (newest.newsPhoto ?? newest.photo) : undefined,
  };
}
