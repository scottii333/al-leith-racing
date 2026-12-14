import { type Grade, type Win, type WinKey, WINS } from '@/lib/data/wins-list';

export type { Grade, Win, WinCountry, WinKey } from '@/lib/data/wins-list';

/** The newest wins first. When two share a date, the one added later comes first. */
export function newestFirst(wins: readonly Win[]): Win[] {
  return wins
    .map((win, order) => ({ win, order }))
    .sort((a, b) => b.win.isoDate.localeCompare(a.win.isoDate) || b.order - a.order)
    .map(({ win }) => win);
}

const GRADE_RANK: Record<Grade, number> = { G1: 3, G2: 2, G3: 1 };

/** A higher number means a bigger race. A win in no Group race is 0. */
export function gradeRank(win: Win): number {
  return win.grade ? GRADE_RANK[win.grade] : 0;
}

/** Every win the app holds, newest first. */
export function getAllWins(): Win[] {
  return newestFirst(WINS);
}

/** The latest wins, newest first. `skip` leaves out the newest ones, already shown elsewhere. */
export function getLatestWins(count: number, skip = 0): Win[] {
  return newestFirst(WINS).slice(skip, skip + count);
}

/**
 * The latest wins in the UAE, newest first: Home and the Wins feature show only these (owner's
 * choice, 14 December 2026, as on the website). `skip` works as in `getLatestWins`.
 */
export function getLatestUaeWins(count: number, skip = 0): Win[] {
  return newestFirst(WINS)
    .filter((win) => win.country === 'uae')
    .slice(skip, skip + count);
}

/**
 * One win by its key, or nothing. The key often comes from a link (untrusted), so only a key
 * that is really in the list finds a win.
 */
export function getWin(key: string | string[] | undefined): Win | undefined {
  if (typeof key !== 'string') return undefined;
  return WINS.find((win) => win.key === (key as WinKey));
}
