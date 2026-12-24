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

/** `leave` cancels the extra sign-in the check opened; the one kept on the phone stays. */
type Proof = { pass: string; leave: () => void } | { answer: DeleteAccountAnswer };

/** Signs in again with the password on a connection of its own, and gives the fresh pass. */
async function proveThePassword(email: string, password: string): Promise<Proof> {
  const cognito = getProofAuth();
  if (!cognito) return { answer: 'unavailable' };
  try {
    const output = await cognito.signIn({ username: email, password });
    if (!output.isSignedIn) return { answer: 'unavailable' };
    const { tokens } = await cognito.fetchAuthSession();
    if (!tokens) return { answer: 'unavailable' };
    const leave = () => void cognito.signOut().catch(() => undefined);
    return { pass: tokens.accessToken.toString(), leave };
  } catch (error) {
    const refusal = signInRefusal(error);
    if (refusal === 'wrong-details') return { answer: 'wrong-password' };
    if (refusal === 'too-many' || refusal === 'network') return { answer: refusal };
    return { answer: 'unavailable' };
  }
}

/** How long a lost answer still counts, so a later sign-in as someone else is never read as "deleted". */
const LOST_ANSWER_MINUTES = 10;
let removalSentAt: number | undefined;

/**
 * After a removal whose answer never came back the account may be gone, and our server then turns
 * the old pass away with a 401 (decision 0097). On the retry that 401 means the first try went through.
 */
function removalMayHaveWorked(): boolean {
  return removalSentAt !== undefined && Date.now() - removalSentAt < LOST_ANSWER_MINUTES * 60_000;
}

/** Asks our API to remove `path` with the fresh pass instead of the one kept on the phone. */
function removeWith(pass: string, path: string): Promise<ApiAnswer> {
  const call = createApiClient({ baseUrl: apiUrl, getPass: () => Promise.resolve(pass) });
  return call(path, { remove: true });
}

/** Checks the password of the person signed in, then sends the removal; nothing is sent when it is wrong. */
export async function removeAfterPassword(
  path: string,
  password: string,
): Promise<{ sent: ApiAnswer } | { answer: DeleteAccountAnswer }> {
  const own = await ownEmail();
  if ('answer' in own) return own;
  const proof = await proveThePassword(own.email, password);
  if ('answer' in proof) return proof;
  const sent = await removeWith(proof.pass, path);
  proof.leave();
  return { sent };
}

async function attemptToDelete(password: string): Promise<DeleteAccountAnswer> {
  const attempt = await removeAfterPassword('/me', password);
  if ('answer' in attempt) return attempt.answer;
  const answer = deleteAnswerFor(attempt.sent);
  removalSentAt = answer === 'network' ? Date.now() : undefined;
  return answer;
}

/**
 * Deletes the signed-in person's account after checking their password. `leave` runs once it is
 * gone and signs the phone out, so no session or saved copy is left behind.
 */
export async function deleteOwnAccount(
  password: string,
  leave: () => Promise<void>,
): Promise<DeleteAccountAnswer> {
  const retry = removalMayHaveWorked();
  const answer = await attemptToDelete(password);
  if (answer !== 'deleted' && !(retry && answer === 'signed-out')) return answer;
  removalSentAt = undefined;
  await leave();
  return 'deleted';
}
