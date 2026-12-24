// The note that says whose Face ID unlock is on: where it is kept, and what an unreadable one means.
import {
  isBiometricUnlockOn,
  keepBiometricUnlockFor,
  markAskedAboutBiometrics,
  readBiometricSwitch,
  turnOffBiometricUnlock,
  turnOnBiometricUnlock,
  unlockWithBiometrics,
  type BiometricStoreApi,
} from '@/lib/auth/biometric-unlock';

const THIS_PHONE_ONLY = 5;

/** A pretend secure store on a phone whose owner's face always matches; `breakSwitch` makes the note unreadable. */
function fakeStore() {
  const values = new Map<string, string>();
  const keptAs = new Map<string, number>();
  let broken = false;
  let prompts = 0;
  const api: BiometricStoreApi = {
    WHEN_UNLOCKED_THIS_DEVICE_ONLY: THIS_PHONE_ONLY,
    canUseBiometricAuthentication: () => true,
    getItemAsync: async (key, options) => {
      if (broken && key === 'biometric-unlock.on') throw new Error('storage busy');
      if (options?.requireAuthentication) prompts += 1;
      return values.get(key) ?? null;
    },
    setItemAsync: async (key, value, { keychainAccessible }) => {
      values.set(key, value);
      keptAs.set(key, keychainAccessible);
    },
    deleteItemAsync: async (key) => void values.delete(key),
  };
  const breakSwitch = (next: boolean) => (broken = next);
  return { api, values, keptAs, breakSwitch, prompts: () => prompts };
}

describe('where the Face ID settings are kept', () => {
  it('is this phone only, so a new phone starts with the password and the question', async () => {
    const store = fakeStore();
    await turnOnBiometricUnlock(store.api, 'Turn on', 'p1');
    await markAskedAboutBiometrics(store.api, 'p1');
    expect(store.keptAs.size).toBe(3);
    expect(new Set(store.keptAs.values())).toEqual(new Set([THIS_PHONE_ONLY]));
  });
});

describe('a switch the phone cannot read', () => {
  it('counts as on, so a fault never opens the app without the lock', async () => {
    const store = fakeStore();
    store.breakSwitch(true);
    expect(await readBiometricSwitch(store.api)).toEqual({ on: true });
    expect(await isBiometricUnlockOn(store.api)).toBe(true);
  });

  it('opens on Unlock without a question once it can be read and turns out to be off', async () => {
    const store = fakeStore();
    const signOut = jest.fn(async () => undefined);
    expect(await unlockWithBiometrics(store.api, 'Open', signOut)).toBe('unlocked');
    expect(store.prompts()).toBe(0);
    expect(signOut).not.toHaveBeenCalled();
  });

  it('still asks for the face when it can be read again and is on', async () => {
    const store = fakeStore();
    await turnOnBiometricUnlock(store.api, 'Turn on', 'p1');
    const before = store.prompts();
    expect(await unlockWithBiometrics(store.api, 'Open', async () => undefined)).toBe('unlocked');
    expect(store.prompts()).toBe(before + 1);
  });

  it('opens with the face even while it stays unreadable', async () => {
    const store = fakeStore();
    await turnOnBiometricUnlock(store.api, 'Turn on', 'p1');
    store.breakSwitch(true);
    expect(await unlockWithBiometrics(store.api, 'Open', async () => undefined)).toBe('unlocked');
  });

  it('leads to the password, never to a dead end, when it was never on and stays unreadable', async () => {
    const store = fakeStore();
    store.values.set('biometric-unlock.on', 'damaged');
    store.breakSwitch(true);
    const signOut = jest.fn(() => turnOffBiometricUnlock(store.api));
    expect(await unlockWithBiometrics(store.api, 'Open', signOut)).toBe('changed');
    expect(signOut).toHaveBeenCalledTimes(1);
    // Signing out removed the damaged note, so the next start is a normal one.
    expect(store.values.size).toBe(0);
  });

  it('goes off after a password sign-in, since it may be an earlier person’s, and stays otherwise', async () => {
    const store = fakeStore();
    await turnOnBiometricUnlock(store.api, 'Turn on', 'p1');
    store.breakSwitch(true);
    await keepBiometricUnlockFor(store.api, 'p1', false);
    expect(store.values.size).toBe(2);
    await keepBiometricUnlockFor(store.api, 'p1', true);
    expect(store.values.size).toBe(0);
  });
});
