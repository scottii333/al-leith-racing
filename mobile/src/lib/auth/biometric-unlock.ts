/**
 * Opening the app with Face ID or a fingerprint (decision 0013). A small value is kept in secure
 * storage that only Face ID or a fingerprint can read; the phone itself makes it unreadable when a
 * new face or fingerprint is added, so the person must then sign in with their password again.
 */

type ProtectOptions = { requireAuthentication?: boolean; authenticationPrompt?: string };

/** What the phone's secure store offers (expo-secure-store), passed in so it can be tested. */
export type BiometricStoreApi = {
  canUseBiometricAuthentication: () => boolean;
  getItemAsync: (key: string, options?: ProtectOptions) => Promise<string | null>;
  setItemAsync: (key: string, value: string, options?: ProtectOptions) => Promise<void>;
  deleteItemAsync: (key: string, options?: ProtectOptions) => Promise<void>;
};

/** Whose unlock it is (our profile id), readable without a prompt so the app knows to ask. */
const SWITCH_KEY = 'biometric-unlock.on';
/** Readable only after Face ID or a fingerprint. */
const LOCKED_KEY = 'biometric-unlock.key';
const LOCKED_VALUE = 'unlock';
/** Profile ids already asked "Use Face ID next time?" (decision 0084); signing out keeps them. */
const ASKED_KEY = 'biometric-unlock.asked';

export type TurnOnResult = 'on' | 'not-set-up' | 'cancelled';
export type UnlockResult = 'unlocked' | 'cancelled' | 'changed';

const protect = (prompt: string): ProtectOptions => ({
  requireAuthentication: true,
  authenticationPrompt: prompt,
});

/** The profile id of the person who turned the unlock on, or nothing when it is off. */
export async function biometricUnlockOwner(store: BiometricStoreApi): Promise<string | undefined> {
  try {
    return (await store.getItemAsync(SWITCH_KEY)) || undefined;
  } catch {
    return undefined;
  }
}

export async function isBiometricUnlockOn(store: BiometricStoreApi): Promise<boolean> {
  return (await biometricUnlockOwner(store)) !== undefined;
}

export async function turnOffBiometricUnlock(store: BiometricStoreApi): Promise<void> {
  await Promise.all([
    store.deleteItemAsync(SWITCH_KEY).catch(() => undefined),
    store.deleteItemAsync(LOCKED_KEY, protect('')).catch(() => undefined),
  ]);
}

/** Saves the protected value, then reads it back once, so the person proves it works before it is on. */
export async function turnOnBiometricUnlock(
  store: BiometricStoreApi,
  prompt: string,
  owner: string,
): Promise<TurnOnResult> {
  if (!store.canUseBiometricAuthentication()) return 'not-set-up';
  try {
    await store.setItemAsync(LOCKED_KEY, LOCKED_VALUE, protect(prompt));
    if ((await store.getItemAsync(LOCKED_KEY, protect(prompt))) !== LOCKED_VALUE) {
      throw new Error('not readable');
    }
    await store.setItemAsync(SWITCH_KEY, owner);
    return 'on';
  } catch {
    // A cancelled prompt must not leave half a setting behind.
    await turnOffBiometricUnlock(store);
    return 'cancelled';
  }
}

/**
 * Asks for Face ID or a fingerprint. A value the phone made unreadable, or a phone with no face or
 * fingerprint left, means the unlock cannot work, so the person is signed out at once and must use the password.
 */
export async function unlockWithBiometrics(
  store: BiometricStoreApi,
  prompt: string,
  signOut: () => Promise<void>,
): Promise<UnlockResult> {
  let value: string | null;
  try {
    value = await store.getItemAsync(LOCKED_KEY, protect(prompt));
  } catch {
    // A phone with no face or fingerprint left can never unlock, so it must not wait here for ever.
    if (store.canUseBiometricAuthentication()) return 'cancelled';
    value = null;
  }
  if (value === LOCKED_VALUE) return 'unlocked';
  // Signing out removes the pass before the switch, so closing the app midway never opens it unlocked.
  await signOut();
  return 'changed';
}

async function askedIds(store: BiometricStoreApi): Promise<string[] | undefined> {
  try {
    return ((await store.getItemAsync(ASKED_KEY)) ?? '').split(',').filter(Boolean);
  } catch {
    return undefined;
  }
}

/** True when this person was asked before. An unreadable note counts as asked, so nobody is nagged. */
export async function wasAskedAboutBiometrics(
  store: BiometricStoreApi,
  profileId: string,
): Promise<boolean> {
  const ids = await askedIds(store);
  return ids === undefined || ids.includes(profileId);
}

/** Written when the question shows, so closing the app midway also counts as an answer. */
export async function markAskedAboutBiometrics(
  store: BiometricStoreApi,
  profileId: string,
): Promise<void> {
  const ids = await askedIds(store);
  if (ids === undefined || ids.includes(profileId)) return;
  await store.setItemAsync(ASKED_KEY, [...ids, profileId].join(',')).catch(() => undefined);
}
