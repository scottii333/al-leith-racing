import type { AdminChoice, AdminWin } from '@/lib/api/admin-content-wins';
import type { Language } from '@/i18n';
import { matchesQuery } from '@/lib/search-match';

export type WinFilter = 'all' | 'shown' | 'hidden';
export const WIN_FILTERS: readonly WinFilter[] = ['all', 'shown', 'hidden'];

/** The horse's name for a win, or nothing when the horse is not in the list. */
export function horseNameOf(win: AdminWin, horses: readonly AdminChoice[]): string {
  return horses.find((horse) => horse.id === win.horseId)?.name ?? '';
}

/** The race name in the app's language. */
export const raceNameOf = (win: AdminWin, language: Language) =>
  language === 'ar' ? win.raceNameAr : win.raceNameEn;

/** The racecourse in the app's language. */
export const racecourseOf = (win: AdminWin, language: Language) =>
  language === 'ar' ? win.racecourseAr : win.racecourseEn;

/**
 * The wins that match the filter and the words typed (horse, race or racecourse, in either
 * language), in the order our server sent them: newest first.
 */
export function filterWins(
  wins: readonly AdminWin[],
  horses: readonly AdminChoice[],
  filter: WinFilter,
  query: string,
): AdminWin[] {
  return wins
    .filter((win) => filter === 'all' || win.hidden === (filter === 'hidden'))
    .filter((win) =>
      matchesQuery(
        [
          horseNameOf(win, horses),
          win.raceNameEn,
          win.raceNameAr,
          win.racecourseEn,
          win.racecourseAr,
        ],
        query,
      ),
    );
}

/** The wins split by the year they were won, newest year first; a year with none is left out. */
export function seasonsOf(wins: readonly AdminWin[]): { year: string; wins: AdminWin[] }[] {
  const seasons: { year: string; wins: AdminWin[] }[] = [];
  for (const win of wins) {
    const year = win.raceDate.slice(0, 4);
    const last = seasons.at(-1);
    if (last?.year === year) last.wins.push(win);
    else seasons.push({ year, wins: [win] });
  }
  return seasons;
}
