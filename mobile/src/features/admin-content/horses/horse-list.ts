import type { ContentHorse } from '@/lib/api/admin-content-horses';
import { matchesQuery } from '@/lib/search-match';

export type HorseFilter = 'all' | 'shown' | 'hidden';
export const HORSE_FILTERS: readonly HorseFilter[] = ['all', 'shown', 'hidden'];

/** The horses that match the chip and the words typed (the name), in the A to Z order our server sends. */
export function filterHorses(
  horses: readonly ContentHorse[],
  filter: HorseFilter,
  query: string,
): ContentHorse[] {
  return horses
    .filter((horse) => filter === 'all' || (filter === 'hidden') === horse.hidden)
    .filter((horse) => matchesQuery([horse.name], query));
}

/** The trainer part of a row's line: the name of one trainer, how many when there are more, nothing when none. */
export function trainersLine(
  names: readonly string[],
  manyWord: (count: number) => string,
): string | undefined {
  const [first] = names;
  if (first === undefined) return undefined;
  return names.length === 1 ? first : manyWord(names.length);
}

/** What the Trainers row of the editor ends with: the first name and how many more ("Antonio Cintra +1"), or "None". */
export function trainersValue(names: readonly string[], noneWord: string): string {
  const [first] = names;
  if (first === undefined) return noneWord;
  return names.length === 1 ? first : `${first} +${names.length - 1}`;
}

/** A row's lighter line: where it was bred, then who trains it, with a dot between. */
export function horseLine(parts: readonly (string | undefined)[]): string | undefined {
  const line = parts.filter(Boolean).join(' · ');
  return line === '' ? undefined : line;
}
