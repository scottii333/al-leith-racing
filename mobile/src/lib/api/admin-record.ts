import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { readRecordPage, type RecordPage } from '@/lib/api/admin-record-read';
import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { filterQuery, NO_FILTER, phoneTimeZone, type RecordFilter } from '@/lib/api/record-filter';
import { isSystemAdmin, type Session, useSession } from '@/lib/session';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/** Entries per page: our server's own default, about two phone screens of lines. */
export const RECORD_PAGE_SIZE = 20;

/** Which page of the admin record: after a cursor, kept to a filter, this many entries. */
export type RecordQuery = { after?: string; filter?: RecordFilter; limit?: number };

/** One page of the admin record, newest first; `after` is the last page's `next`. */
export async function loadRecordPage(
  { after, filter = NO_FILTER, limit = RECORD_PAGE_SIZE }: RecordQuery = {},
  call: Call = callApi,
  timeZone: string = phoneTimeZone(),
): Promise<RecordPage> {
  const start = after ? `&after=${encodeURIComponent(after)}` : '';
  const answer = await call(`/audit-log?limit=${limit}${start}${filterQuery(filter, timeZone)}`);
  if (!answer.ok) throw new ApiFailure(answer.problem);
  const page = readRecordPage(answer.data);
  // An answer of the wrong shape is our server misbehaving, which may pass like a busy server.
  if (!page) throw new ApiFailure('unavailable');
  return page;
}

/** The saved list's label: the admin's own, and only the system admin asks (rule R14). */
export function recordQuery(session: Session | undefined) {
  const admin = isSystemAdmin(session) ? session?.userId : undefined;
  return { key: ['admin-record', admin] as const, on: admin !== undefined };
}

/** How many entries a filter matches in all, asked with a page of one (the sheet's "Show N entries"). */
export async function loadRecordCount(
  filter: RecordFilter,
  call: Call = callApi,
  timeZone: string = phoneTimeZone(),
): Promise<number | undefined> {
  return (await loadRecordPage({ filter, limit: 1 }, call, timeZone)).count;
}

/** The count for a choice on the Filter sheet, asked as it changes; nothing until it is known. */
export function useRecordCount(filter: RecordFilter): number | undefined {
  const { key, on } = recordQuery(useSession());
  const query = useQuery({
    queryKey: [...key, 'count', filter],
    queryFn: () => loadRecordCount(filter),
    enabled: on,
  });
  return query.data;
}

/** The admin record, a page at a time, newest first; a filter keeps only the entries that match. */
export function useAdminRecord(filter: RecordFilter = NO_FILTER) {
  const { key, on } = recordQuery(useSession());
  const query = useInfiniteQuery({
    queryKey: [...key, filter],
    queryFn: ({ pageParam }) => loadRecordPage({ after: pageParam, filter }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last: RecordPage) => last.next,
    enabled: on,
  });
  const entries = useMemo(
    () => (query.data ? query.data.pages.flatMap((page) => page.items) : undefined),
    [query.data],
  );
  return {
    entries,
    loadingMore: query.isFetchingNextPage,
    waiting: query.data === undefined && query.fetchStatus === 'fetching',
    failed: query.isError,
    loadMore: () => {
      if (query.hasNextPage && !query.isFetching) void query.fetchNextPage();
    },
    reload: async () => {
      if (on) await query.refetch();
    },
  };
}
