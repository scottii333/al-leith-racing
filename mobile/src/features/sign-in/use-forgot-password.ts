import { useState } from 'react';

import { oneAtATime } from '@/hooks/use-press-once';
import { type MessageKey } from '@/i18n';
import {
  resetPasswordAndSignIn,
  sendResetCode,
  type ResetAnswer,
  type ResetCodeAnswer,
} from '@/lib/auth/cognito-reset';
import { finishSignIn, type SessionProblem } from '@/lib/auth';

const CODE_ERRORS: Record<Exclude<ResetCodeAnswer, 'sent'>, MessageKey> = {
  'too-many': 'signIn.errors.tooMany',
  network: 'signIn.errors.network',
  unavailable: 'signIn.errors.unavailable',
};

/** The three ends of a reset after which the password is new; any other shows a message. */
type Ended = 'signed-in' | 'others-stay' | 'changed';

const RESET_ERRORS: Record<Exclude<ResetAnswer, Ended>, MessageKey> = {
  'wrong-code': 'forgotPassword.errors.wrongCode',
  'expired-code': 'forgotPassword.errors.expiredCode',
  'weak-password': 'setPassword.weak',
  'password-refused': 'password.notAccepted',
  'too-many': 'signIn.errors.tooMany',
  network: 'signIn.errors.network',
  unavailable: 'signIn.errors.unavailable',
};

/** The words for a refused code request, or nothing when the code was sent. */
export function codeRequestError(answer: ResetCodeAnswer): MessageKey | undefined {
  return answer === 'sent' ? undefined : CODE_ERRORS[answer];
}

/** Where a reset ends: signed in, changed but not signed in, or a message to show. */
export function resetOutcome(answer: ResetAnswer): Ended | MessageKey {
  if (answer === 'signed-in' || answer === 'others-stay' || answer === 'changed') return answer;
  return RESET_ERRORS[answer];
}

/**
 * Where a reset ends once our API was asked who it is. The password is changed either way; without
 * our API's yes, Sign in shows why.
 */
export async function afterReset(
  answer: ResetAnswer,
  finish: () => Promise<SessionProblem | undefined>,
): Promise<Ended | MessageKey> {
  const outcome = resetOutcome(answer);
  if (outcome !== 'signed-in' && outcome !== 'others-stay') return outcome;
  return (await finish()) ? 'changed' : outcome;
}

type Finished = { onSignedIn: (othersStay: boolean) => void; onChanged: () => void };

/** What Cognito is busy with: sending a code, or saving the new password. */
export type ForgotWork = 'send' | 'save';

/**
 * When the 60-second wait starts after asking for a code: when it was sent, and when Cognito
 * said "too many", so taps do not keep asking only to be refused again.
 */
export function waitStartsAt(answer: ResetCodeAnswer, now: number): number | undefined {
  return answer === 'sent' || answer === 'too-many' ? now : undefined;
}

/**
 * Runs every Cognito call of the screen one at a time, saying which one is busy. A tap while
 * Cognito is still answering is dropped, so a double tap never sends two codes.
 */
export function createForgotRunner(
  setWorking: (work: ForgotWork | undefined) => void,
  setError: (error: MessageKey | undefined) => void,
) {
  const once = oneAtATime();
  return <T>(work: ForgotWork, call: () => Promise<T>) =>
    once(async () => {
      setWorking(work);
      setError(undefined);
      try {
        return await call();
      } finally {
        setWorking(undefined);
      }
    });
}

/**
 * The two steps of "Forgot password": the email gets a code, then the code and a new password
 * sign the person in. The email is kept between the steps, so it is typed only once.
 */
export function useForgotPassword({ onSignedIn, onChanged }: Finished) {
  const [email, setEmail] = useState<string>();
  const [working, setWorking] = useState<ForgotWork>();
  const [error, setError] = useState<MessageKey>();
  const [sentAt, setSentAt] = useState<number>();
  const [run] = useState(() => createForgotRunner(setWorking, setError));

  const sendCode = async (to: string) => {
    const answer = await run('send', () => sendResetCode(to));
    if (!answer) return;
    const start = waitStartsAt(answer, Date.now());
    if (start !== undefined) setSentAt(start);
    const problem = codeRequestError(answer);
    if (problem) return setError(problem);
    setEmail(to);
  };

  const save = async (code: string, password: string) => {
    if (!email) return;
    const outcome = await run('save', async () =>
      afterReset(await resetPasswordAndSignIn(email, code, password), finishSignIn),
    );
    if (!outcome) return;
    if (outcome === 'signed-in' || outcome === 'others-stay')
      return onSignedIn(outcome === 'others-stay');
    if (outcome === 'changed') return onChanged();
    setError(outcome);
  };

  return { email, working, error, sentAt, sendCode, save };
}
