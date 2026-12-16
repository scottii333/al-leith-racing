import { loadState, type LoadState } from '@/lib/api/load-state';

/** What the race page shows: the race, "not found", or one of the waits and problems (decision 0064). */
export type RaceChoice = 'race' | 'not-found' | Exclude<LoadState, 'ready'>;

/**
 * Picks it from what `useRace` knows. Our server answers a removed race and another trainer's race
 * alike with "not found", which arrives as null (rule R3).
 */
export function raceChoice(race: unknown, slow: boolean, failed: boolean): RaceChoice {
  const state = loadState({ loaded: race !== undefined, slow, failed });
  if (state !== 'ready') return state;
  return race ? 'race' : 'not-found';
}
