import type { UpcomingRace } from '@/lib/api/races';
import { bySoonest } from '@/lib/data/trainer-races';
import { matchesQuery } from '@/lib/search-match';

/** How the owner's Races list can be sorted (owner decision, 2026-11-14). */
export type RaceSort = 'soonest' | 'latest' | 'trainer';

export const RACE_SORTS: readonly RaceSort[] = ['soonest', 'latest', 'trainer'];

/** A trainer to tick in the Filter and sort sheet: their account and full name. */
export type RaceTrainer = { id: string; name: string };

const byName = (a: string, b: string, language?: string) => a.localeCompare(b, language);

/**
 * The trainers who have upcoming races, A to Z. Trainer accounts are not the public Team page
 * (decision 0063), so the sheet lists the trainers found in the races.
 */
export function trainersIn(races: readonly UpcomingRace[], language?: string): RaceTrainer[] {
  const names = new Map(races.map((race) => [race.trainerId, race.trainerName]));
  return [...names]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => byName(a.name, b.name, language) || byName(a.id, b.id));
}

/**
 * The races from today on of the chosen trainers (none chosen means every trainer) that match the
 * search, which looks at the trainer, the horse, the race and the racecourse.
 */
export function filterRaces(
  races: readonly UpcomingRace[],
  choice: { trainers: readonly string[]; query: string },
  today: string,
): UpcomingRace[] {
  const { trainers, query } = choice;
  return races.filter(
    (race) =>
      race.date >= today &&
      (trainers.length === 0 || trainers.includes(race.trainerId)) &&
      matchesQuery([race.trainerName, race.horse, race.race, race.racecourse], query),
  );
}

/** Sorts a copy. "By trainer" is A to Z by the trainer's full name, each trainer's races soonest first. */
export function sortRaces(
  races: readonly UpcomingRace[],
  sort: RaceSort,
  language?: string,
): UpcomingRace[] {
  switch (sort) {
    case 'soonest':
      return [...races].sort(bySoonest);
    case 'latest':
      return [...races].sort((a, b) => bySoonest(b, a));
    case 'trainer':
      return [...races].sort(
        (a, b) => byName(a.trainerName, b.trainerName, language) || bySoonest(a, b),
      );
  }
}
