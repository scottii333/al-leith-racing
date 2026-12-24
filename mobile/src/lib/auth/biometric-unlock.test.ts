import {
  readBiometricSwitch,
  isBiometricUnlockOn,
  turnOffBiometricUnlock,
  markAskedAboutBiometrics,
  turnOnBiometricUnlock,
  classifyReadError,
  unlockWithBiometrics,
  wasAskedAboutBiometrics,
  type BiometricStoreApi,
} from '@/lib/auth/biometric-unlock';

type Face = 'match' | 'cancel';

/** A pretend secure store: protected values need a matching face, and can be wiped like a new enrolment. */
function fakeStore({ canUse = true } = {}) {
  const values = new Map<string, string>();
  let face: Face = 'match';
  let prompts = 0;
  const api: BiometricStoreApi = {
    WHEN_UNLOCKED_THIS_DEVICE_ONLY: 5,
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
  it('remembers whose unlock it is, and still counts an older switch without a name as on', async () => {
    const store = fakeStore();
    await turnOnBiometricUnlock(store.api, 'Turn on', 'p1');
    expect(await readBiometricSwitch(store.api)).toEqual({ on: true, owner: 'p1' });
    store.values.set('biometric-unlock.on', 'yes');
    expect(await isBiometricUnlockOn(store.api)).toBe(true);
  });

  it('starts off', async () => {
    expect(await isBiometricUnlockOn(fakeStore().api)).toBe(false);
  });

  it('turns on only after the person proves Face ID works', async () => {
    const store = fakeStore();
    expect(await turnOnBiometricUnlock(store.api, 'Turn on', 'p1')).toBe('on');
    expect(store.prompts()).toBe(1);
    expect(await isBiometricUnlockOn(store.api)).toBe(true);
  });

  it('stays off, with nothing left behind, when the prompt is cancelled', async () => {
    const store = fakeStore();
    store.setFace('cancel');
    expect(await turnOnBiometricUnlock(store.api, 'Turn on', 'p1')).toBe('cancelled');
    expect(await isBiometricUnlockOn(store.api)).toBe(false);
    expect(store.values.size).toBe(0);
  });

  it('says so when the phone has no Face ID or fingerprint set up', async () => {
    const store = fakeStore({ canUse: false });
    expect(await turnOnBiometricUnlock(store.api, 'Turn on', 'p1')).toBe('not-set-up');
    expect(await isBiometricUnlockOn(store.api)).toBe(false);
  });

  it('unlocks with a matching face, and a cancel keeps it locked but on', async () => {
    const store = fakeStore();
    await turnOnBiometricUnlock(store.api, 'Turn on', 'p1');
    const signOut = jest.fn(async () => undefined);
    expect(await unlockWithBiometrics(store.api, 'Open', signOut)).toBe('unlocked');
    store.setFace('cancel');
    expect(await unlockWithBiometrics(store.api, 'Open', signOut)).toBe('cancelled');
    expect(await isBiometricUnlockOn(store.api)).toBe(true);
    expect(signOut).not.toHaveBeenCalled();
  });

  it('signs out when the phone has no face or fingerprint left, since the unlock can never work', async () => {
    const store = fakeStore();
    await turnOnBiometricUnlock(store.api, 'Turn on', 'p1');
    const nothingLeft: BiometricStoreApi = {
      ...store.api,
      canUseBiometricAuthentication: () => false,
      getItemAsync: async () => {
        throw new Error('No biometrics are currently enrolled');
      },
    };
    const signOut = jest.fn(async () => undefined);
    expect(await unlockWithBiometrics(nothingLeft, 'Open', signOut)).toBe('changed');
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it('signs out at once after a new face or fingerprint, without waiting for the message', async () => {
    const store = fakeStore();
    await turnOnBiometricUnlock(store.api, 'Turn on', 'p1');
    store.newEnrolment();
    // Like the real sign-out: the pass goes first, then the switch.
    const steps: string[] = [];
    const signOut = async () => {
      steps.push(`pass removed, switch on: ${await isBiometricUnlockOn(store.api)}`);
      await turnOffBiometricUnlock(store.api);
    };
    expect(await unlockWithBiometrics(store.api, 'Open', signOut)).toBe('changed');
    expect(steps).toEqual(['pass removed, switch on: true']);
    expect(await isBiometricUnlockOn(store.api)).toBe(false);
  });

  it('names each kind of failed read', () => {
    expect(
      classifyReadError(
        new Error('Could not authenticate the user: User canceled the authentication. Cancel'),
      ),
    ).toBe('cancelled');
    expect(classifyReadError(new Error('User canceled the operation.'))).toBe('cancelled');
    expect(classifyReadError(new Error('Timeout. Timed out'))).toBe('cancelled');
    expect(classifyReadError(new Error('Authentication is already in progress'))).toBe('cancelled');
    expect(classifyReadError(new Error('Lockout. Too many attempts'))).toBe('locked-out');
    expect(classifyReadError(new Error('Lockout permanent'))).toBe('locked-out');
    expect(classifyReadError(new Error('No biometrics enrolled'))).toBe('changed');
    expect(classifyReadError(new Error('Hardware unavailable'))).toBe('changed');
    expect(classifyReadError(new Error('Key permanently invalidated'))).toBe('changed');
    expect(classifyReadError(new Error('Unable to process'))).toBe('failed');
    expect(classifyReadError('odd')).toBe('failed');
  });

  it('keeps the lock and the unlock on after a lockout, and does not sign out', async () => {
    const store = fakeStore();
    await turnOnBiometricUnlock(store.api, 'Turn on', 'p1');
    const lockedOut: BiometricStoreApi = {
      ...store.api,
      getItemAsync: async () => {
        throw new Error('Could not authenticate the user: Lockout. Too many attempts');
      },
    };
    const signOut = jest.fn(async () => undefined);
    expect(await unlockWithBiometrics(lockedOut, 'Open', signOut)).toBe('locked-out');
    expect(signOut).not.toHaveBeenCalled();
    expect(await isBiometricUnlockOn(store.api)).toBe(true);
  });

  it('signs out when Android reports the fingerprints changed while it still can read', async () => {
    const store = fakeStore();
    await turnOnBiometricUnlock(store.api, 'Turn on', 'p1');
    const changed: BiometricStoreApi = {
      ...store.api,
      getItemAsync: async () => {
        throw new Error('Key permanently invalidated');
      },
    };
    const signOut = jest.fn(async () => undefined);
    expect(await unlockWithBiometrics(changed, 'Open', signOut)).toBe('changed');
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it('keeps the lock and says so on an unknown failure', async () => {
    const store = fakeStore();
    const broken: BiometricStoreApi = {
      ...store.api,
      getItemAsync: async () => {
        throw new Error('Vendor error');
      },
    };
    const signOut = jest.fn(async () => undefined);
    expect(await unlockWithBiometrics(broken, 'Open', signOut)).toBe('failed');
    expect(signOut).not.toHaveBeenCalled();
  });

  it('turns off completely', async () => {
    const store = fakeStore();
    await turnOnBiometricUnlock(store.api, 'Turn on', 'p1');
    await turnOffBiometricUnlock(store.api);
    expect(store.values.size).toBe(0);
  });
});

describe('the Face ID question (decision 0084)', () => {
  it('starts as not asked, and remembers each person on their own', async () => {
    const store = fakeStore();
    expect(await wasAskedAboutBiometrics(store.api, 'p1')).toBe(false);
    await markAskedAboutBiometrics(store.api, 'p1');
    expect(await wasAskedAboutBiometrics(store.api, 'p1')).toBe(true);
    expect(await wasAskedAboutBiometrics(store.api, 'p2')).toBe(false);
    await markAskedAboutBiometrics(store.api, 'p2');
    await markAskedAboutBiometrics(store.api, 'p2');
    expect(store.values.get('biometric-unlock.asked')).toBe('p1,p2');
  });

  it('is not forgotten when the unlock is turned off, for example at sign out', async () => {
    const store = fakeStore();
    await markAskedAboutBiometrics(store.api, 'p1');
    await turnOffBiometricUnlock(store.api);
    expect(await wasAskedAboutBiometrics(store.api, 'p1')).toBe(true);
  });

  it('counts an unreadable note as asked, so nobody is asked twice by mistake', async () => {
    const store = fakeStore();
    store.api.getItemAsync = async () => {
      throw new Error('unreadable');
    };
    expect(await wasAskedAboutBiometrics(store.api, 'p1')).toBe(true);
  });
});
