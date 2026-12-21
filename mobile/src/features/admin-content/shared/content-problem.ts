import { SAVE_PROBLEM_WORDS } from '@/components/ui/save-problem-text';
import type { MessageKey } from '@/i18n';
import type { ContentProblem, ContentRefusal } from '@/lib/api/admin-content-write';
import type { SaveProblem } from '@/lib/api/save-problem';

import type { ContentKind } from './content-kind';

/** One line for every problem that has no special case, so a new one cannot be left without words. */
const PLAIN_WORDS: Record<SaveProblem | Exclude<ContentRefusal, 'name_taken'>, MessageKey> = {
  ...SAVE_PROBLEM_WORDS,
  win_exists: 'adminContent.problems.winExists',
  horse_in_use: 'adminContent.problems.horseInUse',
  horse_hidden: 'adminContent.problems.horseHidden',
  order_mismatch: 'adminContent.problems.orderMismatch',
  alt_required: 'adminContent.problems.altRequired',
  limit_reached: 'adminContent.problems.limitReached',
  reference_not_found: 'adminContent.problems.referenceNotFound',
  translation_not_configured: 'adminContent.problems.translationNotConfigured',
  translation_failed: 'adminContent.problems.translationFailed',
};

/** The words for each reason a content change was not kept; a version conflict has its own card, not a line. */
export function contentProblemWords(problem: ContentProblem, kind: ContentKind): MessageKey {
  if (problem === 'conflict') return 'adminContent.conflict.title';
  if (problem === 'not-found') return 'adminContent.problems.notFound';
  if (problem === 'name_taken') {
    return kind === 'horse'
      ? 'adminContent.problems.nameTaken.horse'
      : 'adminContent.problems.nameTaken.trainer';
  }
  return PLAIN_WORDS[problem];
}
