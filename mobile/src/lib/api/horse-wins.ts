import { type InfiniteData, useInfiniteQuery } from '@tanstack/react-query';

import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { oneOf, record, text, uuid, wholeNumber } from '@/lib/api/read';
import {
  WIN_COUNTRIES,
  WIN_LEVELS,
  WIN_SURFACES,
  type WinLevel,
  type WinSurface,
} from '@/lib/data/horse-win-input';
import type { BredIn } from '@/lib/data/stable-horses';
import { type Session, useSession } from '@/lib/session';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/**
 * One win in a horse's Record, as our server keeps it (rule R28). It is the trainer's own note, in
 * the words typed, and is never the public Wins page.
 */
export type HorseWin = {
  id: string;
  horseId: string;
  raceName: string;
  racecourse: string;
  country: BredIn;
  /** "2026-12-18". */
  raceDate: string;
  level?: WinLevel;
  jockey?: string;
  metres?: number;
  /** "1:36.20". */
  winningTime?: string;
  margin?: string;
  odds?: string;
  fieldSize?: number;
  surface?: WinSurface;
  prize?: string;
  report?: string;
};

/** One page of the Record, newest race first, and where the next page starts, or null on the last page. */
export type HorseWinsPage = { wins: HorseWin[]; next: string | null };

/** Wins per page: enough for most horses in one go, and under our server's limit of 50. */
export const WINS_PER_PAGE = 20;

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
// The same shape our server makes for "after": the last win's day, an underscore, its id.
const CURSOR = /^\d{4}-\d{2}-\d{2}_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
// The same rule as the link of a horse, so a key we send is one our server would accept.
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const day = (value: unknown) => {
  const written = text(value);
  return written && ISO_DAY.test(written) ? written : undefined;
};
const slugOf = (value: string | undefined) =>
  value && value.length <= 60 && SLUG.test(value) ? value : undefined;

/** One win of the answer, or nothing when its shape is wrong, so one bad row never blanks the Record. */
export function readHorseWin(value: unknown): HorseWin | undefined {
  const row = record(value) ?? {};
  const id = uuid(row.id);
  const horseId = uuid(row.horseId);
  const raceName = text(row.raceName);
  const racecourse = text(row.racecourse);
  const country = oneOf(WIN_COUNTRIES, row.country);
  const raceDate = day(row.raceDate);
  if (!id || !horseId || !raceName || !racecourse || !country || !raceDate) return undefined;
  return {
    id,
    horseId,
    raceName,
    racecourse,
    country,
    raceDate,
    level: oneOf(WIN_LEVELS, row.level),
    jockey: text(row.jockey),
    metres: wholeNumber(row.metres),
    winningTime: text(row.winningTime),
    margin: text(row.margin),
    odds: text(row.odds),
    fieldSize: wholeNumber(row.fieldSize),
    surface: oneOf(WIN_SURFACES, row.surface),
    prize: text(row.prize),
    report: text(row.report),
  };
}

/** A page of the answer, or nothing when it is not a list with its next cursor. */
export function readHorseWinsPage(data: unknown): HorseWinsPage | undefined {
  const page = record(data);
  if (!page || !Array.isArray(page.items)) return undefined;
  const next = page.next === null ? null : text(page.next);
  if (next === undefined || (next !== null && !CURSOR.test(next))) return undefined;
  return { wins: page.items.map(readHorseWin).filter((win) => win !== undefined), next };
}

/** The Record of one horse, one page at a time, newest race first. Anyone who sees the horse may read it (R28). */
export async function loadHorseWins(
  slug: string,
  after: string | null,
  call: Call = callApi,
): Promise<HorseWinsPage> {
  const key = slugOf(slug);
  if (!key) throw new ApiFailure('not-found');
  const cursor = after ? `&after=${encodeURIComponent(after)}` : '';
  const answer = await call(`/horses/${key}/wins?limit=${WINS_PER_PAGE}${cursor}`);
  if (!answer.ok) throw new ApiFailure(answer.problem);
  const page = readHorseWinsPage(answer.data);
  // An answer of the wrong shape is our server misbehaving, which may pass like a busy server.
  if (!page) throw new ApiFailure('unavailable');
  return page;
}

/** The label every saved Record starts with, so Add, Edit and Remove can ask all of them again. */
export const HORSE_WINS_LISTS = 'horse-wins';

/** The saved Record's label for one horse, under the person who asks, and whether it may be asked at all. */
export function horseWinsQuery(session: Session | undefined, slug: string | undefined) {
  const key = slugOf(slug);
  return {
    key: [HORSE_WINS_LISTS, session?.userId, key] as const,
    slug: key,
    on: key !== undefined && session !== undefined,
  };
}

/** Every win of the pages loaded so far, in order, with none twice if a page shifted. */
export function horseWinsOf(data: InfiniteData<HorseWinsPage> | undefined): HorseWin[] | undefined {
  if (!data) return undefined;
  const seen = new Set<string>();
  return data.pages
    .flatMap((page) => page.wins)
    .filter((win) => {
      if (seen.has(win.id)) return false;
      seen.add(win.id);
      return true;
    });
}

/** The Record of a horse (R28), with the next page loaded when the list nears its end. */
export function useHorseWins(slug: string | undefined) {
  const { key, slug: asked, on } = horseWinsQuery(useSession(), slug);
  const query = useInfiniteQuery({
    queryKey: key,
    queryFn: ({ pageParam }) => loadHorseWins(asked ?? '', pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next,
    enabled: on,
  });
  return {
    wins: horseWinsOf(query.data),
    /** True while the first page is on its way and nothing is saved yet. */
    waiting: query.data === undefined && query.fetchStatus === 'fetching',
    /** True when the last try failed: with no saved copy the Record says so, with one it shows the copy. */
    failed: query.isError,
    reload: async () => {
      if (on) await query.refetch();
    },
    loadMore: () => {
      if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
    },
    hasMore: query.hasNextPage,
    loadingMore: query.isFetchingNextPage,
  };
}
