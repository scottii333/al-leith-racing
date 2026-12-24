// Cognito's sign-in maths needs secure random numbers, so this must load before the library.
import 'react-native-get-random-values';

import { CognitoAuth, CognitoAuthError, type SignInOutput } from 'amazon-cognito-identity-js';
import * as SecureStore from 'expo-secure-store';

import type { SignInError } from '@/lib/auth';
import { createChunkedSecureStore } from '@/lib/auth/secure-storage';
import { cognitoConfig } from '@/lib/config';

/**
 * Talks to Cognito, where the members' accounts live (decision 0057). Only `src/lib/auth` uses it;
 * the person's role comes from our API, never from Cognito.
 */

/** What happened after the email and password were sent. */
export type SignInAnswer = 'signed-in' | 'new-password' | 'reset-password' | SignInError;

/** Whether this phone holds a working pass. Offline keeps the pass, so it can be tried again later. */
export type KeptSignIn =
  /** `passwordTypedAt` is in milliseconds; renewing the pass never changes it. */
  | { kind: 'signed-in'; userId: string; passwordTypedAt?: number }
  | { kind: 'signed-out' }
  | { kind: 'offline' };

let auth: CognitoAuth | undefined;

/** The one Cognito connection of the app, or nothing when this build has no Cognito settings. */
export function getAuth(): CognitoAuth | undefined {
  if (!cognitoConfig) return undefined;
  auth ??= new CognitoAuth(
    { ...cognitoConfig, tokenStorage: createChunkedSecureStore(SecureStore) },
    undefined,
    false,
  );
  return auth;
}

/**
 * A second Cognito connection that keeps its pass only in memory, so signing in with it again
 * (to prove the password) never replaces or cancels the pass the phone keeps.
 */
export function getProofAuth(): CognitoAuth | undefined {
  if (!cognitoConfig) return undefined;
  const kept = new Map<string, string>();
  const tokenStorage = {
    getItem: (key: string) => Promise.resolve(kept.get(key) ?? null),
    setItem: (key: string, value: string) => Promise.resolve(void kept.set(key, value)),
    removeItem: (key: string) => Promise.resolve(void kept.delete(key)),
  };
  return new CognitoAuth({ ...cognitoConfig, tokenStorage }, undefined, false);
}

/** Cognito's name for the error, or nothing when the error came from inside the app instead. */
export function cognitoErrorName(error: unknown): string | undefined {
  return error instanceof CognitoAuthError ? error.name : undefined;
}

/**
 * True only when Cognito could not be reached: the library reports every network failure with one
 * of these two names. Any other error is a fault in the app, not the person's connection.
 */
export function isOffline(error: unknown): boolean {
  const name = cognitoErrorName(error);
  return name === 'NetworkError' || name === 'RequestTimeoutError';
}

/** What Cognito's refusal means for the person. */
export function signInRefusal(error: unknown): SignInError {
  if (isOffline(error)) return 'network';
  const name = cognitoErrorName(error);
  const message = error instanceof Error ? error.message : '';
  // Cognito locks an account for a while after many wrong passwords; this message is its only sign.
  if (name === 'NotAuthorizedException' && /attempts exceeded/i.test(message)) return 'too-many';
  // The same answer for a wrong password and an unknown email, so nobody can test which emails exist.
  if (name === 'NotAuthorizedException' || name === 'UserNotFoundException') return 'wrong-details';
  if (name === 'TooManyRequestsException' || name === 'TooManyFailedAttemptsException')
    return 'too-many';
  return 'unavailable';
}

function nextStep(output: SignInOutput): SignInAnswer {
  if (output.isSignedIn) return 'signed-in';
  const step = output.nextStep.signInStep;
  // An invited person must choose their own password before their first pass is given.
  if (step === 'CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED') return 'new-password';
  if (step === 'RESET_PASSWORD') return 'reset-password';
  // Codes and other extra steps are switched off in our pool, so meeting one means a setup mistake.
  return 'unavailable';
}

/** A pass left from an earlier person would make Cognito refuse a new sign-in, so it goes first. */
async function forgetEarlierSignIn(cognito: CognitoAuth): Promise<void> {
  const earlier = await cognito.getCurrentUser().catch(() => undefined);
  if (earlier) await cognito.signOut();
}

/** Signs in with email and password. The password never leaves the phone (SRP). */
export async function signInWithCognito(email: string, password: string): Promise<SignInAnswer> {
  const cognito = getAuth();
  if (!cognito) return 'unavailable';
  try {
    await forgetEarlierSignIn(cognito);
    return nextStep(await cognito.signIn({ username: email, password }));
  } catch (error) {
    return signInRefusal(error);
  }
}

/** What happened after an invited person chose their own password. */
export type NewPasswordAnswer =
  'signed-in' | 'weak-password' | 'password-refused' | 'time-up' | 'network' | 'unavailable';

/** What Cognito's refusal of a new password means for the person. */
export function newPasswordRefusal(error: unknown): NewPasswordAnswer {
  if (isOffline(error)) return 'network';
  const name = cognitoErrorName(error);
  if (name === 'InvalidPasswordException') return 'weak-password';
  // A space at the start or end, or a very long text: retrying never works, and length is not the cause.
  if (name === 'InvalidParameterException' || name === 'PasswordHistoryPolicyViolationException')
    return 'password-refused';
  // The waiting step lives only in this run of the app, and Cognito keeps it about 3 minutes.
  if (
    name === 'SignInException' ||
    name === 'SignInRestartRequiredException' ||
    name === 'NotAuthorizedException'
  )
    return 'time-up';
  return 'unavailable';
}

/** Finishes an invited person's first sign-in with the password they chose. */
export async function setNewPasswordWithCognito(newPassword: string): Promise<NewPasswordAnswer> {
  const cognito = getAuth();
  if (!cognito) return 'unavailable';
  try {
    const output = await cognito.confirmSignIn({ challengeResponse: newPassword });
    return output.isSignedIn ? 'signed-in' : 'unavailable';
  } catch (error) {
    return newPasswordRefusal(error);
  }
}

/** Cognito's own answers for a pass that will never work again (removed, disabled, cancelled or reused). */
const PASS_REFUSED = new Set([
  'NotAuthorizedException',
  'UserNotFoundException',
  'UserUnAuthenticatedException',
  'RefreshTokenReuseException',
  'PasswordResetRequiredException',
]);

/** Reads the pass kept on the phone, renewing it when it is about to run out, or always with `renew`. */
export async function keptSignIn(renew = false): Promise<KeptSignIn> {
  const cognito = getAuth();
  if (!cognito) return { kind: 'signed-out' };
  try {
    const { tokens, userSub } = await cognito.fetchAuthSession({ forceRefresh: renew });
    if (!tokens || !userSub) return { kind: 'signed-out' };
    const typed = tokens.accessToken.payload.auth_time;
    const passwordTypedAt = typeof typed === 'number' ? typed * 1000 : undefined;
    return { kind: 'signed-in', userId: userSub, passwordTypedAt };
  } catch (error) {
    // Only Cognito saying the pass is no good signs out (the library already removed it). A busy
    // Cognito, the network or a fault in the app keeps the pass, so it is tried again later.
    const name = cognitoErrorName(error);
    return name && PASS_REFUSED.has(name) ? { kind: 'signed-out' } : { kind: 'offline' };
  }
}

/** The short-lived pass our API checks, or nothing when signed out or offline. */
export async function passForApi(): Promise<string | undefined> {
  const cognito = getAuth();
  if (!cognito) return undefined;
  try {
    const { tokens } = await cognito.fetchAuthSession();
    return tokens?.accessToken.toString();
  } catch {
    return undefined;
  }
}

/** Forgets the pass on this phone and asks Cognito to cancel it, so a copy stops working too. */
export async function signOutOfCognito(): Promise<void> {
  await getAuth()
    ?.signOut()
    .catch(() => undefined);
}
