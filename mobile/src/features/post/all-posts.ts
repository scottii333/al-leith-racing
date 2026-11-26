import { buildSampleUpdates, type FeedPost, findPost } from '@/features/members/sample-posts';
import { SAMPLE_VIDEOS } from '@/lib/data/sample-videos';
import { getTeam } from '@/lib/data/team';
import { mayView, useSession } from '@/lib/session';
import { TEAM_HORSES } from '@/lib/data/team-horses';

/** Each trainer gets this many sample updates, one per horse. */
const SAMPLE_PER_TRAINER = 2;

// Every sample update. Built once: the list does not change while the app is open.
const ALL_POSTS = buildSampleUpdates({
  team: getTeam(),
  horsesOf: (trainer) => TEAM_HORSES[trainer],
  videos: SAMPLE_VIDEOS,
  perTrainer: SAMPLE_PER_TRAINER,
});

/** One sample update by its key (from a link), or nothing. Later the update comes from our server. */
export function getPost(key: string | string[] | undefined): FeedPost | undefined {
  return findPost(ALL_POSTS, key);
}

/** Every sample update. */
export function getAllPosts(): readonly FeedPost[] {
  return ALL_POSTS;
}

/** The update from a link, only when the signed-in person may see it (rule R3). */
export function useVisiblePost(key: string | string[] | undefined): FeedPost | undefined {
  const session = useSession();
  const post = getPost(key);
  return post && mayView(session, [post.author.key]) ? post : undefined;
}
