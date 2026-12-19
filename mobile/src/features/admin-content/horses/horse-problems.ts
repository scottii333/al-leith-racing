import type { MessageKey } from '@/i18n';
import type { ContentProblem } from '@/lib/api/admin-content-write';

/**
 * Where each reason a horse was not saved is said: a taken name sits under the Name box, a changed
 * version is an alert, a wrong name is under its box, and every other reason is the line on top.
 */
export function horseProblems(problem: ContentProblem | undefined, nameBad: boolean) {
  const taken = problem === 'name_taken';
  const nameWords: MessageKey | undefined = taken
    ? 'adminContent.problems.nameTaken.horse'
    : nameBad
      ? 'addHorse.errors.name'
      : undefined;
  return {
    nameWords,
    line: taken || problem === 'conflict' ? undefined : problem,
  };
}
