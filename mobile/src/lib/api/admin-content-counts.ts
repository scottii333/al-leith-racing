import { useQuery } from '@tanstack/react-query';

import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { record, wholeNumber } from '@/lib/api/read';
import { isSystemAdmin, type Session, useSession } from '@/lib/session';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/** How many of each kind the admin manages: shown and hidden together, as the lists show them. */
export type ContentCounts = { trainers: number; horses: number; wins: number; stable: number };

/** The saved admin content: every list and form of the Content area is kept under this label. */
export function adminContentQuery(session: Session | undefined) {
  const admin = isSystemAdmin(session) ? session?.userId : undefined;
  return { key: ['admin-content', admin] as const, on: admin !== undefined };
}

/** A list's `total` (contract: backend/docs/content-api.md, section 4), or nothing when it is not a count. */
function totalOf(data: unknown): number | undefined {
  const total = wholeNumber(record(data)?.total);
  return total !== undefined && total >= 0 ? total : undefined;
}

/** The whole numbers inside the stable numbers (the contract lists eleven), leaving out `version`. */
function stableFigures(data: unknown): number | undefined {
  const fields = record(data);
  if (!fields) return undefined;
  const figures = Object.entries(fields).reduce((sum, [name, value]) => {
    if (name === 'version') return sum;
    if (wholeNumber(value) !== undefined) return sum + 1;
    return sum + (stableFigures(value) ?? 0);
  }, 0);
  return figures > 0 ? figures : undefined;
}

async function ask<T>(
  call: Call,
  path: string,
  read: (data: unknown) => T | undefined,
): Promise<T> {
  const answer = await call(path);
  if (!answer.ok) throw new ApiFailure(answer.problem);
  const value = read(answer.data);
  // An answer of the wrong shape is our server misbehaving, which may pass like a busy server.
  if (value === undefined) throw new ApiFailure('unavailable');
  return value;
}

/** The four counts of the Content page, asked together: one that fails fails the page, never a wrong number. */
export async function loadContentCounts(call: Call = callApi): Promise<ContentCounts> {
  const [trainers, horses, wins, stable] = await Promise.all([
    ask(call, '/admin/content/trainers', totalOf),
    ask(call, '/admin/content/horses', totalOf),
    ask(call, '/admin/content/wins', totalOf),
    ask(call, '/admin/content/stable-facts', stableFigures),
  ]);
  return { trainers, horses, wins, stable };
}

/** The Content page's counts for the system admin; the page shows its error until the server answers. */
export function useContentCounts() {
  const { key, on } = adminContentQuery(useSession());
  const query = useQuery({
    queryKey: [...key, 'counts'],
    queryFn: () => loadContentCounts(),
    enabled: on,
  });
  return {
    counts: query.data,
    waiting: query.data === undefined && query.fetchStatus === 'fetching',
    failed: query.isError,
    reload: async () => {
      if (on) await query.refetch();
    },
  };
}
