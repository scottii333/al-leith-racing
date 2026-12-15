import * as SecureStore from 'expo-secure-store';
import { AppState } from 'react-native';

import { createApiClient } from '@/lib/api/client';
import {
  biometricUnlockOwner,
  isBiometricUnlockOn,
  turnOffBiometricUnlock,
  turnOnBiometricUnlock,
  unlockWithBiometrics,
  type TurnOnResult,
  type UnlockResult,
} from '@/lib/auth/biometric-unlock';
import {
  keptSignIn,
  passForApi,
  setNewPasswordWithCognito,
  signInWithCognito,
  signOutOfCognito,
  type NewPasswordAnswer,
} from '@/lib/auth/cognito';
import { sessionFromProfile } from '@/lib/auth/profile';
import { apiUrl } from '@/lib/config';
import { endSession, startSession } from '@/lib/session';

/**
 * Sign-in, sign-out and keeping the pass fresh (decision 0057). Cognito proves who the person is;
 * our API says what they may do (`GET /me`, decision 0050), so the role never comes from the pass.
 */

/** Why sign-in did not work, in words the screen turns into a message. */
export type SignInError = 'wrong-details' | 'too-many' | 'no-access' | 'unavailable' | 'network';

/** What Sign in does next: open the members' area (nothing), show a message, or open another screen. */
export type SignInResult = SignInError | 'new-password' | 'reset-password' | undefined;

/** Why our API gave no session after Cognito said yes. */
export type SessionProblem = Extract<SignInError, 'no-access' | 'network' | 'unavailable'>;

/**
 * What Set your password does next: open the members' area (nothing), show why not, or `saved`:
 * Cognito kept the new password but our API gave no session, so the person signs in with it.
 */
export type NewPasswordResult = Exclude<NewPasswordAnswer, 'signed-in'> | 'saved' | undefined;

const getFromApi = createApiClient({ baseUrl: apiUrl, getPass: passForApi });

/** Our profile id for the person signed in now, from `GET /me`; Face ID is tied to it. */
let signedInAs: string | undefined;

/** Ends the session on this phone and forgets who it belonged to. */
function forgetSession() {
  signedInAs = undefined;
  endSession();
}

/** Goes up at each sign-out and new sign-in, so an answer from our API already on its way is dropped. */
let round = 0;

/** Asks our API who this is and fills the session; `stale` when a sign-out or sign-in came first. */
async function loadSession(started = round): Promise<SessionProblem | 'stale' | undefined> {
  const answer = await getFromApi('/me');
  if (started !== round) return 'stale';
  if (!answer.ok) {
    if (answer.problem === 'signed-out' || answer.problem === 'refused') return 'no-access';
    // No internet, our API down, or a pass that could not be renewed offline: try again later.
    return answer.problem === 'unavailable' ? 'unavailable' : 'network';
  }
  const result = sessionFromProfile(answer.data);
  if (result.kind === 'no-access') return 'no-access';
  startSession(result.session);
  signedInAs = result.profileId;
  return undefined;
}

/**
 * Finishes a sign-in after Cognito said yes (a password, a new password or an emailed code). Never
 * leaves a half sign-in behind: without a session from our API, the Cognito pass is thrown away too.
 */
export async function finishSignIn(): Promise<SessionProblem | undefined> {
  round += 1;
  const problem = await loadSession().catch(() => 'network' as const);
  // A sign-out while waiting already ended everything.
  if (problem === 'stale') return 'network';
  if (problem) {
    forgetSession();
    await signOutOfCognito();
    return problem;
  }
  await keepFaceIdForItsOwner();
  return undefined;
}

/** Face ID opens the app only for the person who turned it on; anyone else's sign-in turns it off. */
async function keepFaceIdForItsOwner(): Promise<void> {
  const owner = await biometricUnlockOwner(SecureStore);
  if (owner && owner !== signedInAs) await turnOffBiometricUnlock(SecureStore);
}

/** Signs in with email and password. Nothing is returned when the members' area may open. */
export async function signIn(email: string, password: string): Promise<SignInResult> {
  const answer = await signInWithCognito(email, password);
  if (answer !== 'signed-in') return answer;
  return finishSignIn();
}

/** Finishes an invited person's first sign-in with the password they chose. */
export async function setNewPassword(password: string): Promise<NewPasswordResult> {
  const answer = await setNewPasswordWithCognito(password);
  if (answer !== 'signed-in') return answer;
  // Cognito has saved the password: a retry here would fail, and the invitation password is gone.
  return (await finishSignIn()) ? 'saved' : undefined;
}

/** Signs out on this phone and cancels the pass. Face ID goes off too, so the next person starts fresh. */
export async function signOut(): Promise<void> {
  round += 1;
  forgetSession();
  // The pass goes before the Face ID switch: if the app is closed in between, it stays locked.
  await signOutOfCognito();
  await turnOffBiometricUnlock(SecureStore);
}

/** Fills the session from the pass kept on the phone; a removed account is signed out. */
async function signInFromPhone(): Promise<void> {
  const started = round;
  const kept = await keptSignIn();
  if (started !== round) return;
  if (kept.kind === 'signed-out') forgetSession();
  if (kept.kind !== 'signed-in') return;
  // No internet keeps things as they are; coming back to the app tries again.
  const problem = await loadSession(started);
  // Also here: an app closed mid sign-in kept the new person's pass but never checked Face ID.
  if (!problem) await keepFaceIdForItsOwner();
  if (problem === 'no-access') {
    forgetSession();
    await signOutOfCognito();
  }
}

/**
 * When the app opens, signs the person back in from the pass kept on the phone, if it is still good.
 * Each time the app comes back on screen it asks our API again, so a changed or removed role counts.
 */
export async function restoreSignIn(): Promise<void> {
  let last = AppState.currentState;
  AppState.addEventListener('change', (state) => {
    // Only a real return: the Face ID prompt also leaves the app for a moment, and must not reload it.
    if (state === 'active' && last === 'background') void signInFromPhone().catch(() => undefined);
    last = state;
  });
  try {
    await signInFromPhone();
  } catch {
    forgetSession();
  }
}

export type { TurnOnResult, UnlockResult };

/** True when this phone opens the app with Face ID or a fingerprint. */
export const biometricUnlockIsOn = () => isBiometricUnlockOn(SecureStore);
export const turnOnBiometricUnlockHere = async (prompt: string): Promise<TurnOnResult> =>
  signedInAs ? turnOnBiometricUnlock(SecureStore, prompt, signedInAs) : 'cancelled';
export const turnOffBiometricUnlockHere = () => turnOffBiometricUnlock(SecureStore);
export const unlockHere = (prompt: string) => unlockWithBiometrics(SecureStore, prompt, signOut);
