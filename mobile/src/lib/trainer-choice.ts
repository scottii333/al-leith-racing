import type { TeamKey } from '@/lib/data/team';

/** Ticks or unticks one trainer. */
export function toggleTrainer(chosen: readonly TeamKey[], key: TeamKey): TeamKey[] {
  return chosen.includes(key) ? chosen.filter((item) => item !== key) : [...chosen, key];
}

/**
 * What the filter keeps. Ticking every trainer, or none, both mean "every trainer", which is saved
 * as an empty choice so a trainer added later is not left out.
 */
export function appliedTrainers(chosen: readonly TeamKey[], total: number): TeamKey[] {
  return chosen.length >= total ? [] : [...chosen];
}
