import {
  type QueryClient,
  useMutation,
  type UseMutationOptions,
  useQueryClient,
} from '@tanstack/react-query';

import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';
import { likersListsKey } from '@/lib/api/likers';
import { callApi } from '@/lib/api/our-api';
import { feedQuery, type ServerUpdate, updateIdOf } from '@/lib/api/updates';
import { useSession } from '@/lib/session';
import { showToast } from '@/lib/toast';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/** What the updates label holds: a list (the feed, one trainer's), one update, or null for "not found". */
type SavedUpdates = ServerUpdate[] | ServerUpdate | null | undefined;

/** One tap on the heart: which update, and whether the like is now on. */
export type LikeChange = { id: string; liked: boolean };

async function sendLike(id: string, request: ApiRequest, call: Call): Promise<void> {
  // An id our server would refuse is never sent, so a made-up link cannot reach it.
  if (!updateIdOf(id)) throw new ApiFailure('not-found');
  const answer = await call(`/updates/${id}/like`, request);
  if (!answer.ok) throw new ApiFailure(answer.problem);
}

/** Likes an update for the signed-in person. Liking it twice changes nothing on our server (R6). */
export function likeUpdate(id: string, call: Call = callApi): Promise<void> {
  return sendLike(id, { put: true }, call);
}

/** Takes the signed-in person's like away. Doing it twice changes nothing (R6). */
export function unlikeUpdate(id: string, call: Call = callApi): Promise<void> {
  return sendLike(id, { remove: true }, call);
}

/** The update with the person's like on or off; the count moves only when that changes, as on our server. */
export function withLike(update: ServerUpdate, liked: boolean): ServerUpdate {
  if (update.likedByMe === liked) return update;
  const likeCount = Math.max(0, update.likeCount + (liked ? 1 : -1));
  return { ...update, likedByMe: liked, likeCount };
}

/** A saved copy with one update's like set; every other update stays as it is. */
export function likeInSaved(saved: SavedUpdates, { id, liked }: LikeChange): SavedUpdates {
  if (!saved) return saved;
  const set = (update: ServerUpdate) => (update.id === id ? withLike(update, liked) : update);
  return Array.isArray(saved) ? saved.map(set) : set(saved);
}

/** Sets the like on every saved copy of the update this person has: the feed, its own page, a trainer's profile. */
export function likeEverywhere(
  client: QueryClient,
  key: readonly unknown[],
  change: LikeChange,
): void {
  client.setQueriesData<SavedUpdates>({ queryKey: key }, (saved) => likeInSaved(saved, change));
}

const LIKE_KEY = ['like'] as const;
const LIKERS_KEY = likersListsKey(undefined);

/** The saved updates of the signed-in person, as `feedQuery` gives them. */
type Feed = ReturnType<typeof feedQuery>;

// The update was removed: there is nothing to save, and the refresh takes it off the screen.
const isGone = (error: Error) => error instanceof ApiFailure && error.problem === 'not-found';

/**
 * One update's heart: the like shows at once, then our server is asked, one tap at a time and in
 * order. If our server refuses or cannot be reached, the like goes back and a short toast says so.
 */
export function likeMutation(
  client: QueryClient,
  { key, on }: Feed,
  id: string,
  problemWords: string,
): UseMutationOptions<void, Error, boolean> {
  // Signed out, a tap changes nothing on screen and sends nothing.
  if (!on) return { mutationFn: () => Promise.resolve() };
  return {
    mutationKey: LIKE_KEY,
    // Taps on one update reach our server one by one, so a quick on and off never lands out of order.
    scope: { id: `like:${id}` },
    mutationFn: (liked) => (liked ? likeUpdate(id) : unlikeUpdate(id)),
    onMutate: async (liked) => {
      // A refresh already on its way would bring the old like back over the new one.
      await client.cancelQueries({ queryKey: key });
      likeEverywhere(client, key, { id, liked });
    },
    onError: (error, liked) => {
      likeEverywhere(client, key, { id, liked: !liked });
      if (!isGone(error)) showToast(problemWords, 'problem');
    },
    onSettled: () => {
      // Only after the last tap's answer, so an earlier answer never undoes a later tap on screen.
      if (client.isMutating({ mutationKey: LIKE_KEY }) !== 1) return;
      void client.invalidateQueries({ queryKey: key });
      // The Likes sheet gains or loses the person's own row too.
      void client.invalidateQueries({ queryKey: [LIKERS_KEY[0]] });
    },
  };
}

/** Turns the signed-in person's like on (true) or off (false) on one update. */
export function useToggleLike(id: string, problemWords: string): (liked: boolean) => void {
  const client = useQueryClient();
  const feed = feedQuery(useSession());
  return useMutation(likeMutation(client, feed, id, problemWords)).mutate;
}
