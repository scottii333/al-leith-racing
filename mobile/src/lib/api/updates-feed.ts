import {
  infiniteQueryOptions,
  type QueryClient,
  useInfiniteQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useMemo } from 'react';

import type { ApiAnswer, ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { type FeedPage, newestPageOnly, type SavedFeed, updatesOf } from '@/lib/api/saved-updates';
import { feedQuery, loadUpdatePage, UPDATES_PAGE_SIZE } from '@/lib/api/updates';
import { type Session, useSession } from '@/lib/session';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/**
 * One page of the updates the person may see, newest first; `after` is the `next` of the page before.
 * Our server shows a trainer only their own (R3).
 */
export async function loadFeedPage(after: string | null, call: Call = callApi): Promise<FeedPage> {
  const start = after ? `&after=${after}` : '';
  const page = await loadUpdatePage(`/updates?limit=${UPDATES_PAGE_SIZE}${start}`, call);
  return { ...page, at: Date.now() };
}

/** The feed's pages, asked in one way by everything that follows the feed. */
export function feedPages(session: Session | undefined, call: Call = callApi) {
  const { key, on } = feedQuery(session);
  return infiniteQueryOptions({
    queryKey: key,
    // Reading `signal` makes a stopped refresh ask for no further page; without it every page is still asked for.
    queryFn: ({ pageParam, signal }) =>
      signal.aborted ? Promise.reject(signal.reason) : loadFeedPage(pageParam, call),
    initialPageParam: null as string | null,
    getNextPageParam: (last: FeedPage) => last.next,
    enabled: on,
  });
}

type FeedKey = ReturnType<typeof feedQuery>['key'];

/** Stops an older page on its way, which would bring back the pages as they were when it was asked for. */
export async function stopOlderPage(client: QueryClient, key: FeedKey): Promise<void> {
  const state = client.getQueryState(key);
  if (state?.fetchStatus !== 'fetching' || !state.fetchMeta?.fetchMore) return;
  await client.cancelQueries({ queryKey: key, exact: true });
}

/** Lets go of the older pages, so the next refresh is one request again. */
export async function keepNewestPage(client: QueryClient, key: FeedKey): Promise<void> {
  await stopOlderPage(client, key);
  const updatedAt = client.getQueryState(key)?.dataUpdatedAt;
  client.setQueryData<SavedFeed>(key, newestPageOnly, { updatedAt });
}

/** The Updates feed from our server, newest first, a page at a time. */
export function useFeed() {
  const client = useQueryClient();
  const session = useSession();
  const { key, on } = feedQuery(session);
  const query = useInfiniteQuery(feedPages(session));
  const updates = useMemo(() => updatesOf(query.data), [query.data]);
  const moreFailed = query.isFetchNextPageError;
  return {
    updates,
    /** True while the first answer is on its way and nothing is saved yet. */
    waiting: query.data === undefined && query.fetchStatus === 'fetching',
    /** True when the last refresh failed: with no saved copy the screen says so, with one it shows a note. */
    failed: query.isError && !moreFailed,
    /** True while our server has older updates than the ones loaded. */
    hasMore: query.hasNextPage,
    /** True while anything of the feed is on its way, so older updates wait their turn. */
    asking: query.isFetching,
    /** True when the next page did not come; the updates loaded so far stay. */
    moreFailed,
    loadMore: async () => {
      if (query.hasNextPage && !query.isFetching)
        await query.fetchNextPage({ cancelRefetch: false });
    },
    keepNewestPage: () => keepNewestPage(client, key),
    /** Asks again from the top: the older pages come back as the reader scrolls. */
    reload: async () => {
      if (!on) return;
      await keepNewestPage(client, key);
      await query.refetch();
    },
  };
}
