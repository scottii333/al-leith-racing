import {
  forgetThisPhone,
  type PermissionState,
  type PushParts,
  registerThisPhone,
} from './push-registration';

const TOKEN = 'cd'.repeat(32);

function phone(state: PermissionState, over: Partial<PushParts> = {}) {
  const log = {
    asked: 0,
    registered: [] as { pushToken: string; language: string; signedIn: boolean }[],
    forgotten: [] as { pushToken: string; signedIn: boolean }[],
  };
  let current = state;
  const parts: PushParts = {
    isIphone: true,
    permission: async () => current,
    ask: async () => {
      log.asked += 1;
      current = 'granted';
      return current;
    },
    address: async () => TOKEN,
    language: () => 'ar',
    register: async (p, signedIn) => {
      log.registered.push({ ...p, signedIn });
      return true;
    },
    unregister: async (pushToken, signedIn) => {
      log.forgotten.push({ pushToken, signedIn });
      return true;
    },
    ...over,
  };
  return { parts, log };
}

describe('registerThisPhone', () => {
  it('registers a phone that already said yes, in the app language', async () => {
    const { parts, log } = phone('granted');

    expect(await registerThisPhone(true, false, parts)).toBe('registered');
    expect(log.registered).toEqual([{ pushToken: TOKEN, language: 'ar', signedIn: true }]);
    expect(log.asked).toBe(0);
  });

  it('asks once when allowed to and the person never answered', async () => {
    const { parts, log } = phone('undetermined');

    expect(await registerThisPhone(false, true, parts)).toBe('registered');
    expect(log.asked).toBe(1);
    expect(log.registered[0]!.signedIn).toBe(false);
  });

  it('never asks when not allowed to, and leaves the phone alone', async () => {
    const { parts, log } = phone('undetermined');

    expect(await registerThisPhone(true, false, parts)).toBe('no-permission');
    expect(log.asked).toBe(0);
    expect(log.registered).toHaveLength(0);
  });

  it('does nothing for a phone that said no', async () => {
    const { parts, log } = phone('denied');

    expect(await registerThisPhone(true, true, parts)).toBe('no-permission');
    expect(log.asked).toBe(0);
    expect(log.registered).toHaveLength(0);
  });

  it('does nothing on anything but an iPhone', async () => {
    const { parts, log } = phone('granted', { isIphone: false });

    expect(await registerThisPhone(true, true, parts)).toBe('unsupported');
    expect(log.registered).toHaveLength(0);
  });

  it('says failed, and does not throw, when the phone gives no address or breaks', async () => {
    const none = phone('granted', { address: async () => undefined });
    const broken = phone('granted', {
      address: async () => {
        throw new Error('no entitlement');
      },
    });
    const refused = phone('granted', { register: async () => false });

    expect(await registerThisPhone(true, true, none.parts)).toBe('failed');
    expect(await registerThisPhone(true, true, broken.parts)).toBe('failed');
    expect(await registerThisPhone(true, true, refused.parts)).toBe('failed');
  });
});

describe('forgetThisPhone', () => {
  it('asks our server to forget a phone that said yes', async () => {
    const { parts, log } = phone('granted');

    expect(await forgetThisPhone(true, parts)).toBe(true);
    expect(log.forgotten).toEqual([{ pushToken: TOKEN, signedIn: true }]);
  });

  it('does nothing for a phone that never said yes, and never throws', async () => {
    const denied = phone('denied');
    const broken = phone('granted', {
      address: async () => {
        throw new Error('x');
      },
    });

    expect(await forgetThisPhone(true, denied.parts)).toBe(false);
    expect(denied.log.forgotten).toHaveLength(0);
    expect(await forgetThisPhone(true, broken.parts)).toBe(false);
  });
});
