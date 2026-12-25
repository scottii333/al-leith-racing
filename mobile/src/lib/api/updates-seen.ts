import {
  type QueryClient,
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useCallback } from 'react';

import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { record, wholeNumber } from '@/lib/api/read';
import { feedQuery } from '@/lib/api/updates';
import { feedPages, stopOlderPage } from '@/lib/api/updates-feed';
import { clearOnSignOut, type Session, seesAllTrainers, useSession } from '@/lib/session';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/** True for owners and the system admin: our server refuses a trainer, so the app never asks for one. */
export function mayCountUnseen(session: Session | undefined): session is Session {
  return session !== undefined && seesAllTrainers(session);
}

/** The saved count's label: its own, so no code that changes the saved feed lists ever meets a number. */
export function unseenQuery(session: Session | undefined) {
  return {
    key: ['updates-unseen', session?.userId] as const,
    on: mayCountUnseen(session),
  };
}

/** How many updates are new, or nothing when the answer is not a count. */
export function readUnseenCount(data: unknown): number | undefined {
  const count = wholeNumber(record(data)?.count);
  return count !== undefined && count >= 0 ? count : undefined;
}

/** Asks our server how many updates were posted since this person last opened Updates. */
export async function loadUnseenCount(call: Call): Promise<number> {
  const answer = await call('/updates/unseen-count');
  if (!answer.ok) throw new ApiFailure(answer.problem);
  const count = readUnseenCount(answer.data);
  // An answer of the wrong shape is our server misbehaving, which may pass like a busy server.
  if (count === undefined) throw new ApiFailure('unavailable');
  return count;
}

/**
 * The number on the Updates tab, for owners and the admin. It is asked again when the app comes back
 * to the front; until live updates are built, a new update shows then (decision 0008).
 */
export function useUnseenUpdates(): number | undefined {
  const { key, on } = unseenQuery(useSession());
  const query = useQuery({ queryKey: key, queryFn: () => loadUnseenCount(callApi), enabled: on });
  return on ? query.data : undefined;
}

/** The newest update the feed shows, "none" for an empty feed, or nothing until it has loaded. */
export function newestShown(updates: readonly { id: string }[] | undefined): string | undefined {
  if (updates === undefined) return undefined;
  return updates[0]?.id ?? 'none';
}

/** Where the open feed stands, and the newest update already marked seen for this person. */
export type FeedMoment = {
  newest: string | undefined;
  fetching: boolean;
  failed: boolean;
  /** When the feed's newest page last arrived, in milliseconds. */
  answeredAt: number;
  /** When the person opened Updates this time, in milliseconds. */
  openedAt: number;
  lastMarked: string | undefined;
};

/**
 * True once the feed has a fresh answer from this visit: an old copy shown while a refresh loads (or
 * fails) could hide a new update. Nothing is sent again for the same newest update.
 */
export function shouldMarkSeen(moment: FeedMoment): boolean {
  const fresh = !moment.fetching && !moment.failed && moment.answeredAt >= moment.openedAt;
  return fresh && moment.newest !== undefined && moment.newest !== moment.lastMarked;
}

/** The open feed as this phone holds it: its newest page and how its last request went. */
type OpenFeed = {
  data?: { pages: readonly { updates: readonly { id: string }[]; at: number }[] };
  isFetching: boolean;
  isFetchingNextPage: boolean;
  isError: boolean;
  isFetchNextPageError: boolean;
};

/** Where the newest page stands. Loading an older one, or failing to, says nothing about new updates. */
export function newestPageMoment(
  feed: OpenFeed,
): Pick<FeedMoment, 'newest' | 'fetching' | 'failed' | 'answeredAt'> {
  const newestPage = feed.data?.pages[0];
  return {
    newest: newestShown(newestPage?.updates),
    fetching: feed.isFetching && !feed.isFetchingNextPage,
    failed: feed.isError && !feed.isFetchNextPageError,
    answeredAt: newestPage?.at ?? 0,
  };
}

/** The newest update each signed-in person last marked seen, so the same mark is never sent twice. */
const lastMarked = new Map<string, string>();
clearOnSignOut(() => lastMarked.clear());

/** The newest update this person last marked seen on this phone, or nothing. */
export function lastMarkedFor(session: Session | undefined): string | undefined {
  return session ? lastMarked.get(session.userId) : undefined;
}

type MarkSeen = { call: Call; client: QueryClient; session: Session | undefined; newest: string };

/**
 * Tells our server this person has just seen Updates, then clears the number at once. A failure only
 * leaves the number up until the next try, so it is logged, never shown.
 */
export async function markUpdatesSeen({ call, client, session, newest }: MarkSeen): Promise<void> {
  if (!mayCountUnseen(session)) return;
  const answer = await call('/updates/seen', { post: {} });
  if (!answer.ok) {
    console.warn('Could not mark the updates as seen', answer.problem);
    return;
  }
  lastMarked.set(session.userId, newest);
  const { key } = unseenQuery(session);
  // A count asked for before this call could land after it and bring back an old number.
  await client.cancelQueries({ queryKey: key });
  client.setQueryData(key, 0);
}

/**
 * What the open feed needs to mark Updates as seen: where the feed stands, a refresh for each visit,
 * and the call itself. Only owners and the admin are `allowed`.
 */
export function useUpdatesSeen() {
  const client = useQueryClient();
  const session = useSession();
  // The same saved feed as the screen's, so this adds no request of its own.
  const feed = useInfiniteQuery(feedPages(session));
  const { refetch } = feed;
  const refresh = useCallback(async () => {
    // An older page on its way says nothing about new updates; any other request is kept, not started again.
    await stopOlderPage(client, feedQuery(session).key);
    await refetch({ cancelRefetch: false });
  }, [client, session, refetch]);
  const markSeen = useCallback(
    (newest: string) => markUpdatesSeen({ call: callApi, client, session, newest }),
    [client, session],
  );
  return {
    allowed: mayCountUnseen(session),
    ...newestPageMoment(feed),
    lastMarked: lastMarkedFor(session),
    refresh,
    markSeen,
  };
}
