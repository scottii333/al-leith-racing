import type { MessageKey } from '@/i18n';
import type { ChangePasswordAnswer } from '@/lib/auth';

import type { PasswordProblem } from './password-check';

/** A problem shown under one of the three boxes: the phone's own checks, or Cognito's "not right". */
export type ChangeProblem = PasswordProblem | 'wrongCurrent' | 'notAccepted';

/** What the screen does after Cognito answers. */
export type ChangeOutcome =
  | { kind: 'changed'; note?: MessageKey }
  | { kind: 'field'; problem: ChangeProblem }
  | { kind: 'alert'; text: MessageKey }
  | { kind: 'signed-out' }
  | { kind: 'sign-in-again' };

/**
 * A wrong current password and a new one that was refused or too short are the person's to fix, so they show under the
 * box. A busy, lost or unavailable service is not, so it shows in an alert with words used elsewhere.
 */
export function changeOutcome(answer: ChangePasswordAnswer): ChangeOutcome {
  switch (answer) {
    case 'changed':
      return { kind: 'changed' };
    case 'others-stay':
      return { kind: 'changed', note: 'password.othersStay' };
    case 'sign-in-again':
      return { kind: 'sign-in-again' };
    case 'wrong-current':
      return { kind: 'field', problem: 'wrongCurrent' };
    case 'weak':
      return { kind: 'field', problem: 'tooShort' };
    case 'refused':
      return { kind: 'field', problem: 'notAccepted' };
    case 'too-many':
      return { kind: 'alert', text: 'signIn.errors.tooMany' };
    case 'network':
      return { kind: 'alert', text: 'loadProblem.note' };
    case 'signed-out':
      return { kind: 'signed-out' };
    default:
      return { kind: 'alert', text: 'saveProblem.unavailable' };
  }
}
