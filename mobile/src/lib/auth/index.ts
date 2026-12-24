import * as SecureStore from 'expo-secure-store';
import { AppState } from 'react-native';

import type { ApiAnswer, ApiProblem } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { setAccountReader } from '@/lib/api/rules-refusal';
import { type SaveProblem, saveProblemFor } from '@/lib/api/save-problem';
import {
  biometricUnlockOwner,
  isBiometricUnlockOn,
  markAskedAboutBiometrics,
  turnOffBiometricUnlock,
  turnOnBiometricUnlock,
  unlockWithBiometrics,
  wasAskedAboutBiometrics,
  type TurnOnResult,
  type UnlockResult,
} from '@/lib/auth/biometric-unlock';
import {
  keptSignIn,
  setNewPasswordWithCognito,
  signInWithCognito,
  signOutOfCognito,
  type NewPasswordAnswer,
} from '@/lib/auth/cognito';
import { changePasswordWithCognito, type ChangePasswordAnswer } from '@/lib/auth/cognito-password';
import { deleteOwnAccount, type DeleteAccountAnswer } from '@/lib/auth/delete-account';
import { withoutEarlierInstall } from '@/lib/auth/new-install';
import { sessionFromProfile } from '@/lib/auth/profile';
import { runAfterSignOut, runBeforeSignOut } from '@/lib/auth/sign-out-steps';
import {
  endSession,
  getSession,
  mustAgreeToRules,
  type Session,
  startSession,
} from '@/lib/session';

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

/** Our profile id for the person signed in now, from `GET /me`; Face ID is tied to it. */
let signedInAs: string | undefined;

/** True from a password sign-in until the Face ID question was looked at once (decision 0084). */
let faceIdQuestionDue = false;

// Known at once after a sign-out, while Cognito may still be cancelling the pass.
let leftOnPurpose = false;

/** True when this phone surely has no member: false while a kept sign-in is restored or unreachable. */
export async function nobodyIsSignedIn(): Promise<boolean> {
  if (getSession()) return false;
  return leftOnPurpose || (await keptSignIn()).kind === 'signed-out';
}

/** Ends the session on this phone and forgets who it belonged to. */
function forgetSession() {
  leftOnPurpose = true;
  signedInAs = undefined;
  faceIdQuestionDue = false;
  endSession();
  runAfterSignOut();
}

/** Face ID opens the app only for the person who turned it on; anyone else's session turns it off. */
async function keepFaceIdOnlyFor(profileId: string): Promise<void> {
  const owner = await biometricUnlockOwner(SecureStore);
  if (owner && owner !== profileId) await turnOffBiometricUnlock(SecureStore);
}

/** Goes up at each sign-out and new sign-in, so an answer from our API already on its way is dropped. */
let round = 0;

/** Numbers each account answer asked for, so one asked before the account in use never replaces it. */
let asked = 0;
let inUse = 0;

/** Uses this account unless a newer answer is already in use, such as one after I agree. */
function takeIfNewest(ask: number, session: Session) {
  if (ask < inUse) return;
  inUse = ask;
  startSession(session);
}

/** Asks `GET /me`; a first 401 is asked once more, since a clock slip or a deploy can cause one alone. */
async function askWhoThisIs(): Promise<ApiAnswer> {
  const first = await callApi('/me');
  return !first.ok && first.problem === 'signed-out' ? callApi('/me') : first;
}

/** Why `GET /me` gave no account: only a missing account or a pass refused twice means no access. */
function sessionProblemFor(problem: ApiProblem): SessionProblem {
  if (problem === 'not-found' || problem === 'signed-out') return 'no-access';
  // No internet, or a pass that could not be renewed offline: try again later.
  if (problem === 'network' || problem === 'no-pass') return 'network';
  // A busy server, a gateway refusal or a bad request says nothing about this person's access.
  return 'unavailable';
}

/** Asks our API who this is and fills the session; `stale` when a sign-out or sign-in came first. */
async function loadSession(started = round): Promise<SessionProblem | 'stale' | undefined> {
  const ask = ++asked;
  const answer = await askWhoThisIs();
  if (started !== round) return 'stale';
  if (!answer.ok) return sessionProblemFor(answer.problem);
  const result = sessionFromProfile(answer.data);
  if (result.kind === 'no-access') return 'no-access';
  // Before the session starts, so a lock already on screen can never open it with another face.
  await keepFaceIdOnlyFor(result.profileId);
  if (started !== round) return 'stale';
  takeIfNewest(ask, result.session);
  leftOnPurpose = false;
  signedInAs = result.profileId;
  return undefined;
}

/**
 * Finishes a sign-in after Cognito said yes (a password, a new password or an emailed code). Never
 * leaves a half sign-in behind: without a session from our API, the Cognito pass is thrown away too.
 */
export async function finishSignIn(): Promise<SessionProblem | undefined> {
  round += 1;
  // Someone is coming in, so they must not be told to our server as a visitor meanwhile.
  leftOnPurpose = false;
  // Set before the session starts, so the members' area can never open first and miss the question.
  faceIdQuestionDue = true;
  const problem = await loadSession().catch(() => 'network' as const);
  // A sign-out while waiting already ended everything.
  if (problem === 'stale') return 'network';
  if (problem) {
    forgetSession();
    await signOutOfCognito();
    return problem;
  }
  return undefined;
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

/** Changes the password of the person signed in. They stay signed in, with the same pass. */
export const changePassword = (current: string, next: string): Promise<ChangePasswordAnswer> =>
  changePasswordWithCognito(current, next);

/** Deletes the account of the person signed in, after their password is typed again (decision 0097). */
export const deleteAccount = (
  password: string,
  /** Runs once the account is gone, just before the phone signs out, so the screen can leave first. */
  leaving: () => void,
): Promise<DeleteAccountAnswer> =>
  deleteOwnAccount(password, async () => {
    leaving();
    await signOut();
  });

/** Signs out on this phone and cancels the pass. Face ID goes off too, so the next person starts fresh. */
export async function signOut(): Promise<void> {
  // While the pass still works, so our server can forget this phone before it hears of a new owner.
  await runBeforeSignOut();
  round += 1;
  forgetSession();
  // The pass goes before the Face ID switch: if the app is closed in between, it stays locked.
  await signOutOfCognito();
  await turnOffBiometricUnlock(SecureStore);
}

/** Starts the session from the account our API sent back, when it is still the person signed in. */
function takeAccountAnswer(data: unknown): boolean {
  const result = sessionFromProfile(data);
  if (result.kind !== 'member' || result.profileId !== signedInAs) return false;
  // Numbered on arrival, so a `GET /me` sent before it can never bring the rules back.
  takeIfNewest(++asked, result.session);
  return true;
}

/** Why agreeing did not go through: a save problem, or `old-app` when our server has newer rules than this app shows. */
export type RulesProblem = SaveProblem | 'old-app';

/** Asks our API again who this is, after it refused the rules' version, refused a post for them, or sent an answer we cannot use. */
async function reloadAfterRules(started: number): Promise<RulesProblem | undefined> {
  const problem = await loadSession(started);
  if (problem === 'stale') return undefined;
  if (problem === 'no-access') {
    // Removed meanwhile: signed out, as when the app opens.
    forgetSession();
    await signOutOfCognito();
    return undefined;
  }
  if (problem) return problem;
  // Still asked means our server has newer rules than this app shows, so only an app update helps.
  const session = getSession();
  return session && mustAgreeToRules(session) ? 'old-app' : undefined;
}

/**
 * Our server refused a post until the rules are agreed: asks who this is again, so the session
 * learns it must show the rules. Whatever the answer, the refused call itself is not repeated.
 */
setAccountReader(async () => {
  await reloadAfterRules(round);
});

/**
 * Tells our API the person agreed to this version of the community rules (decision 0076). Nothing
 * comes back when the members' area may open; the session then says no more rules are to accept.
 */
export async function agreeToCommunityRules(version: number): Promise<RulesProblem | undefined> {
  const started = round;
  const answer = await callApi('/me/community-rules', { post: { version } });
  // A sign-out while waiting already left this screen.
  if (started !== round) return undefined;
  if (answer.ok && takeAccountAnswer(answer.data)) return undefined;
  if (answer.ok || answer.problem === 'conflict') return reloadAfterRules(started);
  return saveProblemFor(answer);
}

/** Fills the session from the pass kept on the phone; a removed account is signed out. */
async function signInFromPhone(): Promise<void> {
  const started = round;
  const found = await keptSignIn();
  // Someone who signed in meanwhile has a new pass, which must not be thrown away.
  const kept = started === round ? await withoutEarlierInstall(found) : found;
  if (started !== round) return;
  if (kept.kind === 'signed-out') forgetSession();
  if (kept.kind !== 'signed-in') return;
  // No internet keeps things as they are; coming back to the app tries again.
  if ((await loadSession(started)) === 'no-access') {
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
    // A fault here says nothing about the kept pass, so it is asked again.
    leftOnPurpose = false;
  }
}

export type { ChangePasswordAnswer, DeleteAccountAnswer, TurnOnResult, UnlockResult };

/** True when this phone opens the app with Face ID or a fingerprint. */
export const biometricUnlockIsOn = () => isBiometricUnlockOn(SecureStore);
export const turnOnBiometricUnlockHere = async (prompt: string): Promise<TurnOnResult> =>
  signedInAs ? turnOnBiometricUnlock(SecureStore, prompt, signedInAs) : 'cancelled';
/** True once after a password sign-in if "Use Face ID next time?" should show, and notes the person as asked (decision 0084). */
export async function takeFaceIdQuestion(): Promise<boolean> {
  const profileId = signedInAs;
  if (!faceIdQuestionDue || !profileId) return false;
  faceIdQuestionDue = false;
  if (!SecureStore.canUseBiometricAuthentication()) return false;
  if (await isBiometricUnlockOn(SecureStore)) return false;
  if (await wasAskedAboutBiometrics(SecureStore, profileId)) return false;
  await markAskedAboutBiometrics(SecureStore, profileId);
  return true;
}
export const turnOffBiometricUnlockHere = () => turnOffBiometricUnlock(SecureStore);
export const unlockHere = (prompt: string) => unlockWithBiometrics(SecureStore, prompt, signOut);
