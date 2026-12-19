import { type QueryClient, useQueryClient } from '@tanstack/react-query';

import { commentsQuery } from '@/lib/api/comments';
import { horseWinsQuery } from '@/lib/api/horse-wins';
import { likersQuery } from '@/lib/api/likers';
import { viewersListsKey } from '@/lib/api/update-views';
import { type Session, useSession } from '@/lib/session';

type Key = readonly unknown[];

/** The saved Record of one horse, or nothing for a link that is not a horse's. */
export function horseWinsKeys(session: Session | undefined, slug: string | undefined): Key[] {
  const { key, on } = horseWinsQuery(session, slug);
  return on ? [key] : [];
}

/**
 * Everything saved about one update besides the update itself: its comments (their replies are
 * saved under them), its likers and its viewers.
 */
export function updateListKeys(session: Session | undefined, updateId: string | undefined): Key[] {
  const comments = commentsQuery(session, updateId);
  if (!comments.on) return [];
  const likers = likersQuery(session, updateId);
  return [comments.key, likers.key, [...viewersListsKey(session?.userId), comments.id]];
}

/** Marks these saved lists old, so the ones on screen are asked for again; the rest wait until opened. */
export async function refreshKeys(client: QueryClient, keys: readonly Key[]): Promise<void> {
  await Promise.all(keys.map((queryKey) => client.invalidateQueries({ queryKey })));
}

/** Asks again for one horse's Record when it is on screen. */
export function useRefreshHorseWins(slug: string | undefined): () => Promise<void> {
  const client = useQueryClient();
  const session = useSession();
  return () => refreshKeys(client, horseWinsKeys(session, slug));
}

/** Asks again for one update's comments, replies, likers and viewers that are on screen. */
export function useRefreshUpdateLists(updateId: string | undefined): () => Promise<void> {
  const client = useQueryClient();
  const session = useSession();
  return () => refreshKeys(client, updateListKeys(session, updateId));
}
