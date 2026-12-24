import {
  CognitoAuth,
  type CrossTabSyncAdapter,
  type StorageAdapter,
} from 'amazon-cognito-identity-js';

import { keptSignIn, passForApi, signInWithCognito } from '@/lib/auth/cognito';
import { cognitoConfig } from '@/lib/config';

/**
 * After a new password only this phone stays signed in (issue #555). Cognito cancels every pass at
 * once, this phone's too, so the phone then signs in again with the new password.
 */

/** Cognito also cancels a pass made in the same second; without this wait 1 of 5 new passes was lost (decision 0090). */
const NEXT_SECOND_MS = 1100;

export type OnlyThisPhone = 'signed-in' | 'others-stay' | 'signed-out';

/** Cancels every pass of the person who holds this one; true only when Cognito says it did. */
async function cancelEveryPass(pass: string): Promise<boolean> {
  if (!cognitoConfig) return false;
  let cancelled = false;
  // The library empties the storage it works on even when Cognito cannot be reached, so it never gets the phone's own.
  const onlyThePass: StorageAdapter = {
    getItem: (key) => Promise.resolve(key === 'accessToken' ? pass : null),
    setItem: () => Promise.resolve(),
    removeItem: () => Promise.resolve(),
  };
  // It hides a failed cancel from its caller and tells only this listener whether it worked.
  const listener: CrossTabSyncAdapter = {
    start: () => undefined,
    stop: () => undefined,
    broadcast: (event) => (cancelled = event.global === true),
  };
  await new CognitoAuth(cognitoConfig, onlyThePass, listener).signOut({ global: true });
  return cancelled;
}

/** Whether this phone's pass still works. Asks Cognito for a new one; no answer says nothing, so it counts as yes. */
const passWorks = async () => (await keptSignIn(true)).kind !== 'signed-out';

/** Signs in with the new password. A pass that was cancelled too gets one more try, a second later. */
async function signInAgain(email: string, password: string): Promise<boolean> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, NEXT_SECOND_MS));
    if ((await signInWithCognito(email, password)) !== 'signed-in') return false;
    if (await passWorks()) return true;
  }
  return false;
}

/**
 * Signs the person out everywhere, then in again here. When Cognito did not do the first, nothing
 * changes on this phone (`others-stay`); when the second fails, the person must sign in themselves.
 */
export async function signInOnlyHere(email: string, password: string): Promise<OnlyThisPhone> {
  const pass = await passForApi();
  if (!pass) return 'others-stay';
  const cancelled = await cancelEveryPass(pass).catch(() => false);
  // Cognito may have cancelled every pass while its answer got lost; then this phone's own is gone too.
  if (!cancelled && (await passWorks())) return 'others-stay';
  return (await signInAgain(email, password)) ? 'signed-in' : 'signed-out';
}
