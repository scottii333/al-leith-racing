import { useState } from 'react';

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

const RESET_ERRORS: Record<Exclude<ResetAnswer, 'signed-in' | 'changed'>, MessageKey> = {
  'wrong-code': 'forgotPassword.errors.wrongCode',
  'expired-code': 'forgotPassword.errors.expiredCode',
  'weak-password': 'setPassword.weak',
  'too-many': 'signIn.errors.tooMany',
  network: 'signIn.errors.network',
  unavailable: 'signIn.errors.unavailable',
};

/** The words for a refused code request, or nothing when the code was sent. */
export function codeRequestError(answer: ResetCodeAnswer): MessageKey | undefined {
  return answer === 'sent' ? undefined : CODE_ERRORS[answer];
}

/** Where a reset ends: signed in, changed but not signed in, or a message to show. */
export function resetOutcome(answer: ResetAnswer): 'signed-in' | 'changed' | MessageKey {
  return answer === 'signed-in' || answer === 'changed' ? answer : RESET_ERRORS[answer];
}

/**
 * Where a reset ends once our API was asked who it is. The password is changed either way; without
 * our API's yes, Sign in shows why.
 */
export async function afterReset(
  answer: ResetAnswer,
  finish: () => Promise<SessionProblem | undefined>,
): Promise<'signed-in' | 'changed' | MessageKey> {
  const outcome = resetOutcome(answer);
  if (outcome !== 'signed-in') return outcome;
  return (await finish()) ? 'changed' : 'signed-in';
}

type Finished = { onSignedIn: () => void; onChanged: () => void };

/**
 * The two steps of "Forgot password": the email gets a code, then the code and a new password
 * sign the person in. The email is kept between the steps, so it is typed only once.
 */
export function useForgotPassword({ onSignedIn, onChanged }: Finished) {
  const [email, setEmail] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MessageKey>();
  const [resent, setResent] = useState(false);

  async function run<T>(work: () => Promise<T>): Promise<T> {
    setBusy(true);
    setError(undefined);
    try {
      return await work();
    } finally {
      // Even an unexpected failure frees the button, so the person can try again.
      setBusy(false);
    }
  }

  const sendCode = async (to: string) => {
    const problem = codeRequestError(await run(() => sendResetCode(to)));
    if (problem) return setError(problem);
    setResent(email !== undefined);
    setEmail(to);
  };

  const save = async (code: string, password: string) => {
    if (!email) return;
    const outcome = await run(async () =>
      afterReset(await resetPasswordAndSignIn(email, code, password), finishSignIn),
    );
    if (outcome === 'signed-in') return onSignedIn();
    if (outcome === 'changed') return onChanged();
    setError(outcome);
  };

  return { email, busy, error, resent, sendCode, save };
}
