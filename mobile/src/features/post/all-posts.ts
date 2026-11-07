import { buildSamplePosts, type FeedPost, findPost } from '@/features/members/sample-posts';
import { getMember } from '@/lib/data/team';
import { getAllWins } from '@/lib/data/wins';

// Every sample post, newest first. Built once: the list does not change while the app is open.
const ALL_POSTS = buildSamplePosts(getAllWins(), getMember, getAllWins().length);

/** One sample post by its key (from a link), or nothing. Later the post comes from our server. */
export function getPost(key: string | string[] | undefined): FeedPost | undefined {
  return findPost(ALL_POSTS, key);
}

/** Every sample post, newest first. */
export function getAllPosts(): readonly FeedPost[] {
  return ALL_POSTS;
}
