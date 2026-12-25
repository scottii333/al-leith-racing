import { duringSystemPrompt } from '@/lib/system-prompt';

/**
 * Opening the app with Face ID or a fingerprint (decision 0013). A small value is kept in secure
 * storage that only Face ID or a fingerprint can read; the phone itself makes it unreadable when a
 * new face or fingerprint is added, so the person must then sign in with their password again.
 */

type ProtectOptions = { requireAuthentication?: boolean; authenticationPrompt?: string };
type SaveOptions = ProtectOptions & { keychainAccessible: number };

/** What the phone's secure store offers (expo-secure-store), passed in so it can be tested. */
export type BiometricStoreApi = {
  /** The iPhone setting that keeps a value out of every copy made for another phone. */
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: number;
  canUseBiometricAuthentication: () => boolean;
  getItemAsync: (key: string, options?: ProtectOptions) => Promise<string | null>;
  setItemAsync: (key: string, value: string, options: SaveOptions) => Promise<void>;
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
export type UnlockResult = 'unlocked' | 'cancelled' | 'changed' | 'locked-out' | 'failed';

/**
 * Tells why a protected read failed, from the message the phone gives (expo-secure-store has no
 * error codes). Cancels and busy prompts stay quiet; the rest are named so the person is told.
 */
export function classifyReadError(error: unknown): Exclude<UnlockResult, 'unlocked'> {
  const message = (error instanceof Error ? error.message : String(error)).toLowerCase();
  if (/lockout|too many/.test(message)) return 'locked-out';
  if (
    /no biometrics|not enrolled|hardware|invalidated|unsupported|update is required/.test(message)
  ) {
    return 'changed';
  }
  if (/cancel|timeout|in progress|not in the foreground|interaction is not allowed/.test(message)) {
    return 'cancelled';
  }
  return 'failed';
}

const protect = (prompt: string): ProtectOptions => ({
  requireAuthentication: true,
  authenticationPrompt: prompt,
});

/** Saves on this phone only: on another phone the person signs in and is asked about Face ID again. */
const save = (store: BiometricStoreApi, key: string, value: string, options?: ProtectOptions) =>
  store.setItemAsync(key, value, {
    ...options,
    keychainAccessible: store.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });

/** Reads the protected value, which makes the phone ask for the face or fingerprint. */
const askAndRead = (store: BiometricStoreApi, prompt: string) =>
  duringSystemPrompt(() => store.getItemAsync(LOCKED_KEY, protect(prompt)));

/** On without an owner means the phone could not read the switch. */
export type BiometricSwitch = { on: false } | { on: true; owner?: string };

/** Whether the unlock is on and whose it is (a profile id). */
export async function readBiometricSwitch(store: BiometricStoreApi): Promise<BiometricSwitch> {
  try {
    const owner = await store.getItemAsync(SWITCH_KEY);
    return owner ? { on: true, owner } : { on: false };
  } catch {
    // A fault must not open a locked app, so it counts as on; Unlock reads it again, and the password always works.
    return { on: true };
  }
}

export async function isBiometricUnlockOn(store: BiometricStoreApi): Promise<boolean> {
  return (await readBiometricSwitch(store)).on;
}

export async function turnOffBiometricUnlock(store: BiometricStoreApi): Promise<void> {
  await Promise.all([
    store.deleteItemAsync(SWITCH_KEY).catch(() => undefined),
    store.deleteItemAsync(LOCKED_KEY, protect('')).catch(() => undefined),
  ]);
}

/** Turns the unlock off and forgets who was asked about it, as on a phone that never had the app. */
export async function forgetBiometricUnlock(store: BiometricStoreApi): Promise<void> {
  await turnOffBiometricUnlock(store);
  await store.deleteItemAsync(ASKED_KEY).catch(() => undefined);
}

/** Saves the protected value, then reads it back once, so the person proves it works before it is on. */
export async function turnOnBiometricUnlock(
  store: BiometricStoreApi,
  prompt: string,
  owner: string,
): Promise<TurnOnResult> {
  if (!store.canUseBiometricAuthentication()) return 'not-set-up';
  try {
    await save(store, LOCKED_KEY, LOCKED_VALUE, protect(prompt));
    if ((await askAndRead(store, prompt)) !== LOCKED_VALUE) {
      throw new Error('not readable');
    }
    await save(store, SWITCH_KEY, owner);
    return 'on';
  } catch {
    // A cancelled prompt must not leave half a setting behind.
    await turnOffBiometricUnlock(store);
    return 'cancelled';
  }
}

/** Turns the unlock off when it is another person's; one that cannot be read may be, after a password sign-in. */
export async function keepBiometricUnlockFor(
  store: BiometricStoreApi,
  profileId: string,
  typedPassword: boolean,
): Promise<void> {
  const unlock = await readBiometricSwitch(store);
  if (!unlock.on) return;
  const someoneElses = unlock.owner ? unlock.owner !== profileId : typedPassword;
  if (someoneElses) await turnOffBiometricUnlock(store);
}

/**
 * Asks for Face ID or a fingerprint; when the unlock can never work again, the person is signed out and uses the password.
 * Any other failure keeps the lock.
 */
export async function unlockWithBiometrics(
  store: BiometricStoreApi,
  prompt: string,
  signOut: () => Promise<void>,
): Promise<UnlockResult> {
  // Locked only because the switch could not be read before: now it can, and it is off.
  if (!(await isBiometricUnlockOn(store))) return 'unlocked';
  let value: string | null;
  try {
    value = await askAndRead(store, prompt);
  } catch (error) {
    // A phone with no face or fingerprint left can never unlock, so it must not wait here for ever.
    const failure = store.canUseBiometricAuthentication() ? classifyReadError(error) : 'changed';
    if (failure !== 'changed') return failure;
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
  await save(store, ASKED_KEY, [...ids, profileId].join(',')).catch(() => undefined);
}

/** True once per person, when this phone can do it and it is off; the person is then noted as asked. */
export async function mayAskAboutBiometrics(
  store: BiometricStoreApi,
  profileId: string,
): Promise<boolean> {
  if (!store.canUseBiometricAuthentication()) return false;
  if (await isBiometricUnlockOn(store)) return false;
  if (await wasAskedAboutBiometrics(store, profileId)) return false;
  await markAskedAboutBiometrics(store, profileId);
  return true;
}
