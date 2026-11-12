import type { StableHorse } from '@/lib/data/stable-horses';
import type { TeamKey } from '@/lib/data/team';
import { matchesQuery } from '@/lib/search-match';

/** How the owner's Horses list can be sorted (approved owner preview, screen 4b). */
export type HorseSort = 'az' | 'za' | 'trainer' | 'recent';

export const HORSE_SORTS: readonly HorseSort[] = ['az', 'za', 'trainer', 'recent'];

/**
 * The horses of the chosen trainers (none chosen means every trainer) that match the search,
 * which looks at the horse's name and its trainers' names.
 */
export function filterHorses(
  horses: readonly StableHorse[],
  trainers: readonly TeamKey[],
  query: string,
  trainerName: (key: TeamKey) => string,
): StableHorse[] {
  return horses.filter(
    (horse) =>
      (trainers.length === 0 || horse.trainers.some((key) => trainers.includes(key))) &&
      matchesQuery([horse.name, ...horse.trainers.map(trainerName)], query),
  );
}

/**
 * Sorts a copy. "Recently added" puts the newest first: horses a trainer added come after the
 * owner's list, so the list is read from the end.
 */
export function sortHorses(
  horses: readonly StableHorse[],
  sort: HorseSort,
  trainerName: (key: TeamKey) => string,
  language: string,
): StableHorse[] {
  const byName = (a: StableHorse, b: StableHorse) => a.name.localeCompare(b.name, language);
  const firstTrainer = (horse: StableHorse) =>
    horse.trainers[0] ? trainerName(horse.trainers[0]) : '';
  switch (sort) {
    case 'az':
      return [...horses].sort(byName);
    case 'za':
      return [...horses].sort((a, b) => byName(b, a));
    case 'trainer':
      return [...horses].sort(
        (a, b) => firstTrainer(a).localeCompare(firstTrainer(b), language) || byName(a, b),
      );
    case 'recent':
      return [...horses].reverse();
  }
}
