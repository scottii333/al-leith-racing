import type { TeamKey } from '@/lib/data/team';
import { bySoonest, type TrainerRace } from '@/lib/data/trainer-races';
import { matchesQuery } from '@/lib/search-match';

/** How the owner's Races list can be sorted (owner decision, 2026-11-14). */
export type RaceSort = 'soonest' | 'latest' | 'trainer';

export const RACE_SORTS: readonly RaceSort[] = ['soonest', 'latest', 'trainer'];

/**
 * The races from today on of the chosen trainers (none chosen means every trainer) that match the
 * search, which looks at the trainer, the horse, the race and the racecourse.
 */
export function filterRaces(
  races: readonly TrainerRace[],
  choice: { trainers: readonly TeamKey[]; query: string },
  trainerName: (key: TeamKey) => string,
  today: string,
): TrainerRace[] {
  const { trainers, query } = choice;
  return races.filter(
    (race) =>
      race.date >= today &&
      (trainers.length === 0 || trainers.includes(race.trainer)) &&
      matchesQuery([trainerName(race.trainer), race.horse, race.race, race.racecourse], query),
  );
}

/**
 * Sorts a copy. "By trainer" follows the team order (Karl Burke first, as on the Team tab), each
 * trainer's races soonest first.
 */
export function sortRaces(
  races: readonly TrainerRace[],
  sort: RaceSort,
  teamOrder: readonly TeamKey[],
): TrainerRace[] {
  const rank = (race: TrainerRace) => teamOrder.indexOf(race.trainer);
  switch (sort) {
    case 'soonest':
      return [...races].sort(bySoonest);
    case 'latest':
      return [...races].sort((a, b) => bySoonest(b, a));
    case 'trainer':
      return [...races].sort((a, b) => rank(a) - rank(b) || bySoonest(a, b));
  }
}
