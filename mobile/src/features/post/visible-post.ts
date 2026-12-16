import { useMemo } from 'react';

import { type FeedPost, toFeedPost } from '@/features/members/feed-post';
import { useUpdate } from '@/lib/api/updates';
import { mayView, type Session, useSession } from '@/lib/session';

/**
 * The post when this person may see it, null when not (rule R3), or nothing while unknown. Our
 * server already answers "not found"; this second check keeps a changed answer from showing it.
 */
export function visiblePost(
  post: FeedPost | null | undefined,
  session: Session | undefined,
): FeedPost | null | undefined {
  if (!post) return post;
  return mayView(session, [post.author.id]) ? post : null;
}

/** The update from a link, from our server, with where its loading stands. */
export function useVisiblePost(key: string | string[] | undefined) {
  const session = useSession();
  const server = useUpdate(key);
  const post = useMemo(() => {
    if (!server.update) return server.update;
    return visiblePost(toFeedPost(server.update), session);
  }, [server.update, session]);
  return { ...server, post };
}
