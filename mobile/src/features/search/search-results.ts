import type { PublicTrainer, PublicWin } from '@/features/public-content/public-views';
import { matchesQuery } from '@/lib/search-match';

/** One card in the Search results: a win or a trainer. */
export type SearchResult =
  { kind: 'win'; win: PublicWin } | { kind: 'trainer'; member: PublicTrainer };

/** The chips above the results: everything, only wins, or only the team. */
export type SearchFilter = 'all' | 'win' | 'trainer';

/** The words each item can be found by, already translated by the caller. */
export type SearchTexts = {
  win: (win: PublicWin) => readonly string[];
  member: (member: PublicTrainer) => readonly string[];
};

/**
 * Everything that matches what was typed: trainers first (there are few, and a name search
 * usually means them), then wins in the order given. Nothing typed finds nothing.
 */
export function findResults(
  query: string,
  wins: readonly PublicWin[],
  team: readonly PublicTrainer[],
  texts: SearchTexts,
): SearchResult[] {
  if (query.trim().length === 0) return [];
  const trainers = team
    .filter((member) => matchesQuery(texts.member(member), query))
    .map((member) => ({ kind: 'trainer', member }) as const);
  const found = wins
    .filter((win) => matchesQuery(texts.win(win), query))
    .map((win) => ({ kind: 'win', win }) as const);
  return [...trainers, ...found];
}

/** The results a chip shows. */
export function filterResults(results: readonly SearchResult[], filter: SearchFilter) {
  return filter === 'all' ? [...results] : results.filter((result) => result.kind === filter);
}

/** Each chip with its count. "All" is always there; a chip with nothing in it is left out. */
export function searchChips(results: readonly SearchResult[]) {
  const chips: { filter: SearchFilter; count: number }[] = [
    { filter: 'all', count: results.length },
    { filter: 'win', count: filterResults(results, 'win').length },
    { filter: 'trainer', count: filterResults(results, 'trainer').length },
  ];
  return chips.filter((chip) => chip.filter === 'all' || chip.count > 0);
}

/** A stable key for a list row. */
export function resultKey(result: SearchResult): string {
  return result.kind === 'win' ? `win-${result.win.key}` : `trainer-${result.member.key}`;
}
