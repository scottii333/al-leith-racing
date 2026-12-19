import { useQuery } from '@tanstack/react-query';

import { adminContentQuery } from '@/lib/api/admin-content-counts';
import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { record, text, uuid, wholeNumber } from '@/lib/api/read';
import { readWin } from '@/lib/content/read-win';
import type { ContentWin } from '@/lib/content/types';
import { useSession } from '@/lib/session';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/** A win as the admin's list sends it: the public win, whether it is hidden, its version, and its odds. */
export type AdminWin = ContentWin & {
  hidden: boolean;
  /** Sent back with a save, so a change someone else made first is never overwritten. */
  version: number;
  odds?: string;
};

/** A horse or a trainer a win can point to: its id and name, and whether it is hidden. */
export type AdminChoice = { id: string; name: string; hidden: boolean };

/** What the Wins screens need together: the wins and the names their horses and trainers go by. */
export type WinsData = { wins: AdminWin[]; horses: AdminChoice[]; trainers: AdminChoice[] };

/** One win from the admin's list or from a save, or nothing when a needed part is wrong. */
export function readAdminWin(value: unknown): AdminWin | undefined {
  const row = record(value);
  const win = readWin(value);
  const version = wholeNumber(row?.version);
  if (!row || !win || version === undefined || version < 1) return undefined;
  return { ...win, hidden: row.hidden === true, version, odds: text(row.odds) };
}

/** The `items` of an admin list (contract section 4), or nothing when the answer is not a list. */
function itemsOf(data: unknown): unknown[] | undefined {
  const items = record(data)?.items;
  return Array.isArray(items) ? items : undefined;
}

function readChoices(data: unknown, nameKey: string): AdminChoice[] | undefined {
  return itemsOf(data)?.flatMap((item) => {
    const row = record(item);
    const id = uuid(row?.id);
    const name = text(row?.[nameKey]);
    return id && name ? [{ id, name, hidden: row?.hidden === true }] : [];
  });
}

async function ask<T>(call: Call, path: string, read: (data: unknown) => T | undefined) {
  const answer = await call(path);
  if (!answer.ok) throw new ApiFailure(answer.problem);
  const value = read(answer.data);
  // An answer of the wrong shape is our server misbehaving, which may pass like a busy server.
  if (value === undefined) throw new ApiFailure('unavailable');
  return value;
}

/** Every win, hidden ones too, with the horses and trainers they name; one bad row is left out, never the page. */
export async function loadWinsData(call: Call = callApi): Promise<WinsData> {
  const [wins, horses, trainers] = await Promise.all([
    ask(call, '/admin/content/wins', (data) =>
      itemsOf(data)?.flatMap((item) => readAdminWin(item) ?? []),
    ),
    ask(call, '/admin/content/horses', (data) => readChoices(data, 'name')),
    ask(call, '/admin/content/trainers', (data) => readChoices(data, 'fullName')),
  ]);
  return { wins, horses, trainers };
}

/** The win with this id, or nothing. */
export const winOfId = (data: WinsData | undefined, id: string) =>
  data?.wins.find((win) => win.id === id);

/** The admin's Wins from our server, saved under the admin's own label, and how to ask again. */
export function useAdminWins() {
  const { key, on } = adminContentQuery(useSession());
  const query = useQuery({
    queryKey: [...key, 'wins'],
    queryFn: () => loadWinsData(),
    enabled: on,
  });
  return {
    data: query.data,
    waiting: query.data === undefined && query.fetchStatus === 'fetching',
    failed: query.isError,
    /** Asks again and gives the newest answer, or nothing when it could not be had. */
    reload: async () => (on ? (await query.refetch()).data : undefined),
  };
}
