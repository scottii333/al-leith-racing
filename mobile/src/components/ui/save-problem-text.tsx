import { ErrorText } from '@/components/ui/error-text';
import { type MessageKey, useTranslation } from '@/i18n';
import type { SaveProblem } from '@/lib/api/save-problem';
import { photoDone, type PhotoResult } from '@/lib/change-photo';

/** The words for each reason a save did not go through. */
export const SAVE_PROBLEM_WORDS: Record<SaveProblem, MessageKey> = {
  'signed-out': 'saveProblem.signedOut',
  refused: 'saveProblem.refused',
  words: 'saveProblem.words',
  'daily-files': 'saveProblem.dailyFiles',
  'daily-adds': 'saveProblem.dailyAdds',
  // The same advice as a list that could not load, so it is written once.
  network: 'loadProblem.note',
  unavailable: 'saveProblem.unavailable',
};

/** What a toast says when something was saved without its photo; nothing when the photo was kept or none was sent. */
export function photoLostWords(result: PhotoResult | undefined): MessageKey | undefined {
  if (!result || photoDone(result)) return undefined;
  return result === 'daily-files' ? 'photo.keptDailyFiles' : 'photo.keptNotSent';
}

/** Says why a form's save did not go through, read aloud when it appears. Nothing when there is no problem. */
export function SaveProblemText({ problem }: { problem: SaveProblem | undefined }) {
  const { t } = useTranslation();
  return <ErrorText text={problem ? t(SAVE_PROBLEM_WORDS[problem]) : undefined} />;
}
