import type { SaveProblem } from '@/lib/api/save-problem';
import type { AddRaceResult, EditRaceResult } from '@/lib/api/trainer-races';
import type { RaceProblem } from '@/lib/data/trainer-races';

/** The one line over the boxes: the race is already added, or why our server did not keep it. */
export type RaceSaveLine = 'duplicate' | SaveProblem;

/** What Add a race and Edit race do with our server's answer. */
export type RaceAddOutcome =
  | { done: true }
  | { done: false; problems: readonly RaceProblem[]; line: RaceSaveLine | undefined };

/**
 * Saved closes the sheet; any other answer keeps the boxes and says why. A horse our server does not
 * know turns the Horse box red, because the trainer must choose again.
 */
export function outcomeOfRaceAdd(answer: AddRaceResult | EditRaceResult): RaceAddOutcome {
  if (answer === 'added' || answer === 'saved') return { done: true };
  if (answer === 'horse-not-found') return { done: false, problems: ['horse'], line: undefined };
  return { done: false, problems: [], line: answer };
}
