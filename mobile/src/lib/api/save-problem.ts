import type { ApiAnswer } from '@/lib/api/client';

/** Why our server did not keep something, in words a form turns into a message. */
export type SaveProblem =
  'signed-out' | 'refused' | 'words' | 'daily-files' | 'network' | 'unavailable';

/** The `errorCode` of our server's answer to a rude word (decision 0116). */
export const WORDS_NOT_ALLOWED_CODE = 'words_not_allowed';

/** The `errorCode` of our server's answer once a member sent the most files of one day (decision 0051). */
export const DAILY_FILES_CODE = 'daily_upload_limit';

/** Turns our API's refusal into the one a form explains. A pass that could not be renewed reads as no connection. */
export function saveProblemFor(answer: Extract<ApiAnswer, { ok: false }>): SaveProblem {
  if (answer.code === WORDS_NOT_ALLOWED_CODE) return 'words';
  if (answer.code === DAILY_FILES_CODE) return 'daily-files';
  switch (answer.problem) {
    case 'signed-out':
      return 'signed-out';
    case 'network':
    case 'no-pass':
      return 'network';
    case 'unavailable':
      return 'unavailable';
    default:
      return 'refused';
  }
}
