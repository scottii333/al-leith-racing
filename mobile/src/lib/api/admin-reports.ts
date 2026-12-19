import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import {
  dedupeReports,
  type ReportAction,
  readReportsPage,
  type ReportsPage,
} from '@/lib/api/admin-reports-read';
import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';
import { readUnreadCount } from '@/lib/api/notifications-unread';
import { callApi } from '@/lib/api/our-api';
import { type SaveProblem, saveProblemFor } from '@/lib/api/save-problem';
import { isSystemAdmin, type Session, useSession } from '@/lib/session';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/** Reports per page: our server's own default, about two phone screens of rows. */
export const REPORTS_PAGE_SIZE = 20;

/** One page of the admin's reports, open ones first; `after` is the last page's `next`. */
export async function loadReportsPage(
  after: string | undefined,
  call: Call = callApi,
): Promise<ReportsPage> {
  const start = after ? `&after=${encodeURIComponent(after)}` : '';
  const answer = await call(`/reports?limit=${REPORTS_PAGE_SIZE}${start}`);
  if (!answer.ok) throw new ApiFailure(answer.problem);
  const page = readReportsPage(answer.data);
  // An answer of the wrong shape is our server misbehaving, which may pass like a busy server.
  if (!page) throw new ApiFailure('unavailable');
  return page;
}

/** How many reports are open, counted by our server up to 100. */
export async function loadOpenReportCount(call: Call = callApi): Promise<number> {
  const answer = await call('/reports/open-count');
  if (!answer.ok) throw new ApiFailure(answer.problem);
  // The same shape as the bell's count: `{ count }`, a whole number from zero.
  const count = readUnreadCount(answer.data);
  if (count === undefined) throw new ApiFailure('unavailable');
  return count;
}

/**
 * How a close ended: closed, already closed by someone (or with another report about the same
 * thing), gone, or why it was not saved.
 */
export type CloseResult = 'closed' | 'already-closed' | 'gone' | SaveProblem;

/** Closes one report with the admin's decision; our server closes the others about the same thing too. */
export async function closeReport(
  id: string,
  action: ReportAction,
  call: Call = callApi,
): Promise<CloseResult> {
  const answer = await call(`/reports/${encodeURIComponent(id)}/close`, { post: { action } });
  if (answer.ok) return 'closed';
  if (answer.problem === 'conflict') return 'already-closed';
  if (answer.problem === 'not-found') return 'gone';
  return saveProblemFor(answer.problem);
}

/** The saved lists' label: the admin's own, and only the system admin asks (rule R22). */
export function reportsQuery(session: Session | undefined) {
  const admin = isSystemAdmin(session) ? session?.userId : undefined;
  return { key: ['reports', admin] as const, on: admin !== undefined };
}

/**
 * The lists a close changes: the reports and their number, the updates (a removed one goes), the
 * accounts (a removed one shows Removed) and the admin record. Nothing after a sign-out, which clears them anyway.
 */
export function listsAfterClose(result: CloseResult): readonly string[] {
  return result === 'signed-out'
    ? []
    : ['reports', 'updates', 'members', 'trainer-accounts', 'admin-record'];
}

/** The number on Account › Admin › Reports, for the system admin only. */
export function useOpenReportCount(): number | undefined {
  const { key, on } = reportsQuery(useSession());
  const query = useQuery({
    queryKey: [...key, 'open-count'],
    queryFn: () => loadOpenReportCount(),
    enabled: on,
  });
  return query.data;
}

/** The admin's reports, a page at a time, each report once. */
export function useReports() {
  const { key, on } = reportsQuery(useSession());
  const query = useInfiniteQuery({
    queryKey: [...key, 'list'],
    queryFn: ({ pageParam }) => loadReportsPage(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last: ReportsPage) => last.next,
    enabled: on,
  });
  const reports = useMemo(
    () => (query.data ? dedupeReports(query.data.pages.flatMap((page) => page.items)) : undefined),
    [query.data],
  );
  return {
    reports,
    /** True when every page is loaded, so every open report is in `reports`. */
    complete: query.data !== undefined && !query.hasNextPage,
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

/** Close a report, then ask again for every list it changes. */
export function useCloseReport() {
  const client = useQueryClient();
  return async (id: string, action: ReportAction): Promise<CloseResult> => {
    const result = await closeReport(id, action);
    for (const list of listsAfterClose(result)) void client.invalidateQueries({ queryKey: [list] });
    return result;
  };
}
