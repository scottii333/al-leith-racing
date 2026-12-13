import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { AppState } from 'react-native';

import {
  isBiometricUnlockOn,
  turnOffBiometricUnlock,
  turnOnBiometricUnlock,
  unlockWithBiometrics,
  type TurnOnResult,
  type UnlockResult,
} from '@/lib/auth/biometric-unlock';
import { sessionFromClaims } from '@/lib/auth/claims';
import { createChunkedSecureStore } from '@/lib/auth/secure-storage';
import { supabaseConfig } from '@/lib/config';
import { endSession, getSession, startSession } from '@/lib/session';

/**
 * Sign-in, sign-out and keeping the pass fresh: the only things the app asks Supabase directly
 * (root CLAUDE.md). Everything else will go through our API, which checks the role again.
 */

/** Why sign-in did not work, in words the screen turns into a message. */
export type SignInError = 'wrong-details' | 'too-many' | 'no-access' | 'unavailable' | 'network';

let client: SupabaseClient | undefined;

function getClient(): SupabaseClient | undefined {
  if (!supabaseConfig) return undefined;
  client ??= createClient(supabaseConfig.url, supabaseConfig.publishableKey, {
    auth: {
      storage: createChunkedSecureStore(SecureStore),
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
  return client;
}

/** Reads the checked pass and fills the session, or signs out when the account has no access. */
async function applyPass(supabase: SupabaseClient): Promise<SignInError | undefined> {
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data) return 'network';
  const result = sessionFromClaims(data.claims);
  if (result.kind === 'no-access') {
    await supabase.auth.signOut({ scope: 'local' });
    endSession();
    return 'no-access';
  }
  startSession(result.session);
  return undefined;
}

/** What the sign-in service's answer means for the person. */
function refusal(status: number | undefined): SignInError {
  // The same message for a wrong email and a wrong password, so nobody can test which emails exist.
  if (status === 400) return 'wrong-details';
  // The service turns away many tries in a short time; saying so stops people retrying at once.
  if (status === 429) return 'too-many';
  return 'network';
}

/** Signs in with email and password. Nothing is returned on success. */
export async function signIn(email: string, password: string): Promise<SignInError | undefined> {
  const supabase = getClient();
  if (!supabase) return 'unavailable';
  try {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return refusal(error.status);
    const problem = await applyPass(supabase);
    // Never leave a half sign-in behind: a pass the app could not read is thrown away.
    if (problem) await supabase.auth.signOut({ scope: 'local' });
    return problem;
  } catch {
    return 'network';
  }
}

/** Signs out on this phone and forgets the pass. Face ID goes off too, so the next person starts fresh. */
export async function signOut(): Promise<void> {
  endSession();
  // The pass goes before the Face ID switch: if the app is closed in between, it stays locked.
  await getClient()
    ?.auth.signOut({ scope: 'local' })
    .catch(() => undefined);
  await turnOffBiometricUnlock(SecureStore);
}

/** Starts the session from the pass kept on the phone, if there is one. */
async function signInFromPhone(supabase: SupabaseClient): Promise<void> {
  const { data } = await supabase.auth.getSession();
  if (data.session) await applyPass(supabase);
}

/**
 * When the app opens, signs the person back in from the pass kept on the phone, if it is still
 * good. Also refreshes the pass only while the app is on screen, as Supabase advises for phones.
 */
export async function restoreSignIn(): Promise<void> {
  const supabase = getClient();
  if (!supabase) return;
  AppState.addEventListener('change', (state) => {
    if (state !== 'active') {
      supabase.auth.stopAutoRefresh();
      return;
    }
    supabase.auth.startAutoRefresh();
    // An app opened without internet stays signed out; coming back to it tries the kept pass again.
    if (!getSession()) void signInFromPhone(supabase).catch(endSession);
  });
  supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') endSession();
    // A fresh pass may carry a changed or removed role, so it is read again. Supabase asks for
    // its own calls to wait until this listener has returned.
    if (event === 'TOKEN_REFRESHED')
      setTimeout(() => void applyPass(supabase).catch(endSession), 0);
  });
  try {
    await signInFromPhone(supabase);
  } catch {
    endSession();
  }
}

export type { TurnOnResult, UnlockResult };

/** True when this phone opens the app with Face ID or a fingerprint. */
export const biometricUnlockIsOn = () => isBiometricUnlockOn(SecureStore);
export const turnOnBiometricUnlockHere = (prompt: string) =>
  turnOnBiometricUnlock(SecureStore, prompt);
export const turnOffBiometricUnlockHere = () => turnOffBiometricUnlock(SecureStore);
export const unlockHere = (prompt: string) => unlockWithBiometrics(SecureStore, prompt, signOut);
