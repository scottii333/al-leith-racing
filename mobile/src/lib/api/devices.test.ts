import { type DeviceCalls, registerPhone, unregisterPhone } from './devices';

jest.mock('react-native-get-random-values', () => ({}));

const TOKEN = 'ab'.repeat(32);

function calls() {
  const seen: { who: 'member' | 'visitor'; path: string; body: unknown }[] = [];
  const parts: DeviceCalls = {
    member: async (path, request) => {
      seen.push({ who: 'member', path, body: request?.post });
      return { ok: true, data: null };
    },
    visitor: async (path, body) => {
      seen.push({ who: 'visitor', path, body });
      return { ok: true };
    },
    installKey: async () => undefined,
  };
  return { seen, parts };
}

describe('registerPhone', () => {
  it('sends the iPhone address and language with the member pass when signed in', async () => {
    const { seen, parts } = calls();

    expect(await registerPhone({ pushToken: TOKEN, language: 'ar' }, true, parts)).toBe(true);
    expect(seen).toEqual([
      {
        who: 'member',
        path: '/devices',
        body: { platform: 'ios', pushToken: TOKEN, language: 'ar' },
      },
    ]);
  });

  it('sends it with no pass for a phone with no account', async () => {
    const { seen, parts } = calls();

    await registerPhone({ pushToken: TOKEN, language: 'en' }, false, parts);

    expect(seen[0]!.who).toBe('visitor');
  });

  it('sends the install key with both messages when the phone has one', async () => {
    const { seen, parts } = calls();
    const keyed = { ...parts, installKey: async () => 'ef'.repeat(32) };

    await registerPhone({ pushToken: TOKEN, language: 'en' }, false, keyed);
    await unregisterPhone(TOKEN, true, keyed);

    expect(seen.map((call) => (call.body as { installKey?: string }).installKey)).toEqual([
      'ef'.repeat(32),
      'ef'.repeat(32),
    ]);
  });

  it('never sends an address that is not Apple-shaped', async () => {
    const { seen, parts } = calls();

    expect(await registerPhone({ pushToken: 'nope', language: 'en' }, true, parts)).toBe(false);
    expect(await registerPhone({ pushToken: 'ab'.repeat(2), language: 'en' }, false, parts)).toBe(
      false,
    );
    expect(seen).toHaveLength(0);
  });

  it('says no when our server refuses', async () => {
    const refusing: DeviceCalls = {
      member: async () => ({ ok: false, problem: 'refused' }),
      visitor: async () => ({ ok: false, problem: 'network' }),
      installKey: async () => undefined,
    };

    expect(await registerPhone({ pushToken: TOKEN, language: 'en' }, true, refusing)).toBe(false);
    expect(await registerPhone({ pushToken: TOKEN, language: 'en' }, false, refusing)).toBe(false);
  });
});

describe('unregisterPhone', () => {
  it('asks our server to forget the phone, with the pass while signed in', async () => {
    const { seen, parts } = calls();

    expect(await unregisterPhone(TOKEN, true, parts)).toBe(true);
    expect(seen).toEqual([
      { who: 'member', path: '/devices/unregister', body: { pushToken: TOKEN } },
    ]);
  });

  it('refuses a junk address without calling', async () => {
    const { seen, parts } = calls();

    expect(await unregisterPhone('x', false, parts)).toBe(false);
    expect(seen).toHaveLength(0);
  });
});
