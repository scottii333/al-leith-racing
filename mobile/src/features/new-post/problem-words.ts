import { SAVE_PROBLEM_WORDS } from '@/components/ui/save-problem-text';
import type { MessageKey } from '@/i18n';
import type { SaveProblem } from '@/lib/api/save-problem';

/** The reason our server gave, for the alert's second line. A file that did not reach storage has no reason to give. */
export function problemWords(problem: SaveProblem | 'upload-failed'): MessageKey | undefined {
  return problem === 'upload-failed' ? undefined : SAVE_PROBLEM_WORDS[problem];
}
