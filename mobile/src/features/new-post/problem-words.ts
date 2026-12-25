import { SAVE_PROBLEM_WORDS } from '@/components/ui/save-problem-text';
import type { MessageKey } from '@/i18n';
import type { SaveProblem } from '@/lib/api/save-problem';

/**
 * The alert for a post or an edit that was not kept: what failed, then the reason our server gave, if any.
 * What failed ends in "Try again", which is wrong on a full day, so then the reason stands alone.
 */
export function problemAlert(
  failed: MessageKey,
  problem: SaveProblem | 'upload-failed',
): { title: MessageKey; text?: MessageKey } {
  if (problem === 'upload-failed') return { title: failed };
  const words = SAVE_PROBLEM_WORDS[problem];
  return problem === 'daily-files' ? { title: words } : { title: failed, text: words };
}
