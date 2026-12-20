import type { MessageKey } from '@/i18n';
import type { DeleteAccountAnswer } from '@/lib/auth';

/** A problem shown under the password box. */
export type DeleteProblem = 'missing' | 'wrongPassword';

/** What the screen does after the answer. */
export type DeleteOutcome =
  | { kind: 'deleted' }
  | { kind: 'field'; problem: DeleteProblem }
  | { kind: 'alert'; text: MessageKey }
  | { kind: 'signed-out' };

/**
 * A wrong password is the person's to fix, so it shows under the box. Everything else is not, so
 * it shows in an alert, with words used elsewhere where they fit.
 */
export function deleteOutcome(answer: DeleteAccountAnswer): DeleteOutcome {
  switch (answer) {
    case 'deleted':
      return { kind: 'deleted' };
    case 'wrong-password':
      return { kind: 'field', problem: 'wrongPassword' };
    case 'too-many':
      return { kind: 'alert', text: 'signIn.errors.tooMany' };
    case 'last-admin':
      return { kind: 'alert', text: 'deleteAccount.lastAdmin' };
    case 'network':
      return { kind: 'alert', text: 'loadProblem.note' };
    case 'signed-out':
      return { kind: 'signed-out' };
    default:
      return { kind: 'alert', text: 'saveProblem.unavailable' };
  }
}
