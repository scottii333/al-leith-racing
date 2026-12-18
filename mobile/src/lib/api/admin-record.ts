import { useInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { readRecordPage, type RecordPage } from '@/lib/api/admin-record-read';
import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { isSystemAdmin, type Session, useSession } from '@/lib/session';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/** Entries per page: our server's own default, about two phone screens of lines. */
export const RECORD_PAGE_SIZE = 20;

/** One page of the admin record, newest first; `after` is the last page's `next`. */
export async function loadRecordPage(
  after: string | undefined,
  call: Call = callApi,
): Promise<RecordPage> {
  const start = after ? `&after=${encodeURIComponent(after)}` : '';
  const answer = await call(`/audit-log?limit=${RECORD_PAGE_SIZE}${start}`);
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

/** The admin record, a page at a time, newest first. */
export function useAdminRecord() {
  const { key, on } = recordQuery(useSession());
  const query = useInfiniteQuery({
    queryKey: key,
    queryFn: ({ pageParam }) => loadRecordPage(pageParam),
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
