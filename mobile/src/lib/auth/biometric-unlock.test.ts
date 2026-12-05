import {
  isBiometricUnlockOn,
  turnOffBiometricUnlock,
  turnOnBiometricUnlock,
  unlockWithBiometrics,
  type BiometricStoreApi,
} from '@/lib/auth/biometric-unlock';

type Face = 'match' | 'cancel';

/** A pretend secure store: protected values need a matching face, and can be wiped like a new enrolment. */
function fakeStore({ canUse = true } = {}) {
  const values = new Map<string, string>();
  let face: Face = 'match';
  let prompts = 0;
  const api: BiometricStoreApi = {
    canUseBiometricAuthentication: () => canUse,
    getItemAsync: async (key, options) => {
      if (options?.requireAuthentication) {
        prompts += 1;
        if (face === 'cancel') throw new Error('User canceled the operation.');
      }
      return values.get(key) ?? null;
    },
    setItemAsync: async (key, value) => {
      values.set(key, value);
    },
    deleteItemAsync: async (key) => {
      values.delete(key);
    },
  };
  return {
    api,
    values,
    setFace: (next: Face) => (face = next),
    prompts: () => prompts,
    /** What the phone does when a new face or fingerprint is added. */
    newEnrolment: () => values.delete('biometric-unlock.key'),
  };
}

describe('biometric unlock', () => {
  it('starts off', async () => {
    expect(await isBiometricUnlockOn(fakeStore().api)).toBe(false);
  });

  it('turns on only after the person proves Face ID works', async () => {
    const store = fakeStore();
    expect(await turnOnBiometricUnlock(store.api, 'Turn on')).toBe('on');
    expect(store.prompts()).toBe(1);
    expect(await isBiometricUnlockOn(store.api)).toBe(true);
  });

  it('stays off, with nothing left behind, when the prompt is cancelled', async () => {
    const store = fakeStore();
    store.setFace('cancel');
    expect(await turnOnBiometricUnlock(store.api, 'Turn on')).toBe('cancelled');
    expect(await isBiometricUnlockOn(store.api)).toBe(false);
    expect(store.values.size).toBe(0);
  });

  it('says so when the phone has no Face ID or fingerprint set up', async () => {
    const store = fakeStore({ canUse: false });
    expect(await turnOnBiometricUnlock(store.api, 'Turn on')).toBe('not-set-up');
    expect(await isBiometricUnlockOn(store.api)).toBe(false);
  });

  it('unlocks with a matching face, and a cancel keeps it locked but on', async () => {
    const store = fakeStore();
    await turnOnBiometricUnlock(store.api, 'Turn on');
    expect(await unlockWithBiometrics(store.api, 'Open')).toBe('unlocked');
    store.setFace('cancel');
    expect(await unlockWithBiometrics(store.api, 'Open')).toBe('cancelled');
    expect(await isBiometricUnlockOn(store.api)).toBe(true);
  });

  it('asks for the password, and turns off, after a new face or fingerprint is added', async () => {
    const store = fakeStore();
    await turnOnBiometricUnlock(store.api, 'Turn on');
    store.newEnrolment();
    expect(await unlockWithBiometrics(store.api, 'Open')).toBe('changed');
    expect(await isBiometricUnlockOn(store.api)).toBe(false);
  });

  it('turns off completely', async () => {
    const store = fakeStore();
    await turnOnBiometricUnlock(store.api, 'Turn on');
    await turnOffBiometricUnlock(store.api);
    expect(store.values.size).toBe(0);
  });
});
