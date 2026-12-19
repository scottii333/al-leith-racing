import type { SaveWinResult } from '@/lib/api/horse-win-save';
import type { SaveProblem } from '@/lib/api/save-problem';

/** The one line over the boxes: the win is already on the record, or why our server did not keep it. */
export type WinSaveLine = 'duplicate' | SaveProblem;

/** What Add a win and Edit win do with our server's answer. */
export type WinSaveOutcome = { done: true } | { done: false; line: WinSaveLine };

/**
 * Saved closes the sheet; any other answer keeps the boxes and says why. A horse or win our server
 * no longer knows reads as a refusal, since nothing was saved.
 */
export function outcomeOfWinSave(answer: SaveWinResult): WinSaveOutcome {
  if (answer === 'saved') return { done: true };
  return { done: false, line: answer === 'not-found' ? 'refused' : answer };
}
