import { ErrorText } from '@/components/ui/error-text';
import { type MessageKey, useTranslation } from '@/i18n';
import type { SaveProblem } from '@/lib/api/save-problem';

/** The words for each reason a save did not go through. */
export const SAVE_PROBLEM_WORDS: Record<SaveProblem, MessageKey> = {
  'signed-out': 'saveProblem.signedOut',
  refused: 'saveProblem.refused',
  words: 'saveProblem.words',
  // The same advice as a list that could not load, so it is written once.
  network: 'loadProblem.note',
  unavailable: 'saveProblem.unavailable',
};

/** Says why a form's save did not go through, read aloud when it appears. Nothing when there is no problem. */
export function SaveProblemText({ problem }: { problem: SaveProblem | undefined }) {
  const { t } = useTranslation();
  return <ErrorText text={problem ? t(SAVE_PROBLEM_WORDS[problem]) : undefined} />;
}
