import type { EditHorseResult } from '@/lib/api/edit-horse';
import type { AddHorseResult } from '@/lib/api/horses';
import type { SaveProblem } from '@/lib/api/save-problem';
import type { HorseProblem } from '@/lib/data/horse-input';

/** What Add or Edit a horse does with our server's answer. */
export type AddOutcome =
  | { done: true }
  | { done: false; problems: readonly HorseProblem[]; saveProblem: SaveProblem | undefined };

/**
 * Saved closes the sheet; any other failure is one line, with the boxes kept. A name our server
 * already has turns the Name box red, because that horse may belong to another trainer.
 */
export function outcomeOfAdd(answer: AddHorseResult | EditHorseResult): AddOutcome {
  if (answer === 'added' || answer === 'saved') return { done: true };
  if (answer === 'duplicate')
    return { done: false, problems: ['duplicate'], saveProblem: undefined };
  return { done: false, problems: [], saveProblem: answer };
}
