import { Paths } from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';
import Storage from 'expo-sqlite/kv-store';
import { Platform } from 'react-native';

import { forgetBiometricUnlock } from '@/lib/auth/biometric-unlock';
import { keptSignIn, signOutOfCognito, type KeptSignIn } from '@/lib/auth/cognito';

/**
 * An iPhone keeps secure storage when the app is deleted, so a new install could open signed in.
 * Plain storage goes with the app, so a mark there says this install was looked at (issue #551).
 */
const LOOKED_AT = 'auth.install-looked-at';

function wasLookedAt(): boolean {
  try {
    return Storage.getItemSync(LOOKED_AT) !== null;
  } catch {
    // A failed read is not proof of a new install, so the times decide again.
    return false;
  }
}

function markLookedAt(): void {
  try {
    Storage.setItemSync(LOOKED_AT, 'yes');
  } catch {
    // The next start looks again and finds the same answer.
  }
}

/** When this install began: the app's own folder is made then, and an update keeps it. */
function installedAt(): number | undefined {
  try {
    return Paths.document.info().creationTime;
  } catch {
    return undefined;
  }
}

/** A time that is not known counts as "before", which costs one password at most. */
function typedInThisInstall(passwordTypedAt: number | undefined): boolean {
  const installed = installedAt();
  return Boolean(passwordTypedAt && installed && passwordTypedAt >= installed);
}

/**
 * The kept sign-in, unless its password was typed before this install began: then it is thrown away,
 * with Face ID. A person who only updates the app typed it after installing, so they stay signed in.
 */
export async function withoutEarlierInstall(kept: KeptSignIn): Promise<KeptSignIn> {
  // Offline says nothing yet and lets nobody in, so the next try decides.
  if (Platform.OS !== 'ios' || kept.kind === 'offline' || wasLookedAt()) return kept;
  if (kept.kind === 'signed-in' && typedInThisInstall(kept.passwordTypedAt)) {
    markLookedAt();
    return kept;
  }
  await forgetBiometricUnlock(SecureStore);
  if (kept.kind === 'signed-in') {
    await signOutOfCognito();
    // Marked only once the pass is really gone, so a failed removal is tried again and never opens.
    if ((await keptSignIn()).kind !== 'signed-out') return { kind: 'offline' };
  }
  markLookedAt();
  return { kind: 'signed-out' };
}
