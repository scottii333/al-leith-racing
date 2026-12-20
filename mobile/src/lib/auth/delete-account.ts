import { createApiClient, type ApiAnswer } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { record } from '@/lib/api/read';
import { getProofAuth, signInRefusal } from '@/lib/auth/cognito';
import { apiUrl } from '@/lib/config';

/**
 * Deleting the account (decision 0097): the password is typed again and checked by Cognito, and
 * the fresh pass it gives goes to our API's `DELETE /me`, which only accepts a password typed in
 * the last 5 minutes. Our API never sees the password.
 */

/** How deleting ended: the account is gone, or why it is not. */
export type DeleteAccountAnswer =
  | 'deleted'
  | 'wrong-password'
  | 'too-many'
  | 'last-admin'
  | 'signed-out'
  | 'network'
  | 'unavailable';

/** The code our server puts on its 409 for the only system admin left. */
const LAST_ADMIN_CODE = 'last_system_admin';

/** What our API's answer to `DELETE /me` means for the person. */
export function deleteAnswerFor(answer: ApiAnswer): DeleteAccountAnswer {
  if (answer.ok) return 'deleted';
  if (answer.problem === 'conflict') {
    return answer.code === LAST_ADMIN_CODE ? 'last-admin' : 'unavailable';
  }
  if (answer.problem === 'signed-out') return 'signed-out';
  if (answer.problem === 'network' || answer.problem === 'no-pass') return 'network';
  return 'unavailable';
}

type Own = { email: string } | { answer: DeleteAccountAnswer };

/** The email of the account signed in, from our own server, so it is the one Cognito knows. */
async function ownEmail(): Promise<Own> {
  const answer = await callApi('/me');
  if (!answer.ok) return { answer: deleteAnswerFor(answer) };
  const email = record(answer.data)?.email;
  return typeof email === 'string' && email !== '' ? { email } : { answer: 'unavailable' };
}

type Proof = { pass: string } | { answer: DeleteAccountAnswer };

/** Signs in again with the password on a connection of its own, and gives the fresh pass. */
async function proveThePassword(email: string, password: string): Promise<Proof> {
  const cognito = getProofAuth();
  if (!cognito) return { answer: 'unavailable' };
  try {
    const output = await cognito.signIn({ username: email, password });
    if (!output.isSignedIn) return { answer: 'unavailable' };
    const { tokens } = await cognito.fetchAuthSession();
    return tokens ? { pass: tokens.accessToken.toString() } : { answer: 'unavailable' };
  } catch (error) {
    const refusal = signInRefusal(error);
    if (refusal === 'wrong-details') return { answer: 'wrong-password' };
    if (refusal === 'too-many' || refusal === 'network') return { answer: refusal };
    return { answer: 'unavailable' };
  }
}

/** Sends the removal with the fresh pass instead of the one kept on the phone. */
async function removeWith(pass: string): Promise<DeleteAccountAnswer> {
  const call = createApiClient({ baseUrl: apiUrl, getPass: () => Promise.resolve(pass) });
  return deleteAnswerFor(await call('/me', { remove: true }));
}

/**
 * Deletes the signed-in person's account after checking their password. `leave` runs once it is
 * gone and signs the phone out, so no session or saved copy is left behind.
 */
export async function deleteOwnAccount(
  password: string,
  leave: () => Promise<void>,
): Promise<DeleteAccountAnswer> {
  const own = await ownEmail();
  if ('answer' in own) return own.answer;
  const proof = await proveThePassword(own.email, password);
  if ('answer' in proof) return proof.answer;
  const answer = await removeWith(proof.pass);
  if (answer === 'deleted') await leave();
  return answer;
}
