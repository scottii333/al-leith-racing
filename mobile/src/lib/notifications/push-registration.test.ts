import { fakePhone as phone, TOKEN } from './fake-phone';
import { createPhoneRegistrar } from './push-registration';

describe('register', () => {
  it('says nothing as a visitor while a member may still be signed in', async () => {
    const { parts, log } = phone('granted', { nobodySignedIn: async () => false });
    const registrar = createPhoneRegistrar(parts);

    expect(await registrar.register(false, 'visitor', false)).toBe('failed');
    expect(await registrar.register(true, 'me', false)).toBe('registered');
    expect(log.registered.map((sent) => sent.signedIn)).toEqual([true]);
  });

  // The "Turn on" button, while a kept sign-in cannot be read yet (offline).
  it('still asks when tapped, though it cannot send yet', async () => {
    const { parts, log } = phone('undetermined', { nobodySignedIn: async () => false });

    expect(await createPhoneRegistrar(parts).register(false, 'visitor', true)).toBe('failed');
    expect(log.asked).toBe(1);
    expect(log.registered).toHaveLength(0);
  });

  it('registers a phone that already said yes, in the app language', async () => {
    const { parts, log } = phone('granted');

    expect(await createPhoneRegistrar(parts).register(true, 'me', false)).toBe('registered');
    expect(log.registered).toEqual([{ pushToken: TOKEN, language: 'ar', signedIn: true }]);
    expect(log.asked).toBe(0);
  });

  it('asks once when allowed to and the person never answered', async () => {
    const { parts, log } = phone('undetermined');

    expect(await createPhoneRegistrar(parts).register(false, 'me', true)).toBe('registered');
    expect(log.asked).toBe(1);
    expect(log.registered[0]!.signedIn).toBe(false);
  });

  it('never asks when not allowed to, and leaves the phone alone', async () => {
    const { parts, log } = phone('undetermined');

    expect(await createPhoneRegistrar(parts).register(true, 'me', false)).toBe('no-permission');
    expect(log.asked).toBe(0);
    expect(log.registered).toHaveLength(0);
  });

  it('does nothing for a phone that said no', async () => {
    const { parts, log } = phone('denied');

    expect(await createPhoneRegistrar(parts).register(true, 'me', true)).toBe('no-permission');
    expect(log.asked).toBe(0);
    expect(log.registered).toHaveLength(0);
  });

  it('does nothing on anything but an iPhone', async () => {
    const { parts, log } = phone('granted', { isIphone: false });

    expect(await createPhoneRegistrar(parts).register(true, 'me', true)).toBe('unsupported');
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

    expect(await createPhoneRegistrar(none.parts).register(true, 'me', true)).toBe('failed');
    expect(await createPhoneRegistrar(broken.parts).register(true, 'me', true)).toBe('failed');
    expect(await createPhoneRegistrar(refused.parts).register(true, 'me', true)).toBe('failed');
  });
});

describe('the address loop of build 5', () => {
  it('sends one message even when asking Apple for the address answers with an event', async () => {
    const { parts, log } = phone('granted');
    const registrar = createPhoneRegistrar(parts);
    let asked = 0;
    parts.address = async () => {
      asked += 1;
      // Apple answers every ask with an event, as the phone does; the hook hands it on.
      void registrar.addressChanged(TOKEN, true, 'me');
      return TOKEN;
    };

    await registrar.register(true, 'me', false);
    await registrar.register(true, 'me', false);

    expect(asked).toBe(1);
    expect(log.registered).toHaveLength(1);
  });

  it('sends again for a new address, a new person or a new language', async () => {
    const { parts, log } = phone('granted');
    let language: 'en' | 'ar' = 'ar';
    parts.language = () => language;
    const registrar = createPhoneRegistrar(parts);

    await registrar.register(true, 'a', false);
    await registrar.addressChanged('ef'.repeat(32), true, 'a');
    await registrar.addressChanged('ef'.repeat(32), true, 'b');
    language = 'en';
    await registrar.register(true, 'b', false);

    expect(log.registered.map((r) => [r.pushToken.slice(0, 2), r.language])).toEqual([
      ['cd', 'ar'],
      ['ef', 'ar'],
      ['ef', 'ar'],
      ['ef', 'en'],
    ]);
  });

  it('tries again after a failure, but never in a loop on its own', async () => {
    let up = false;
    const { parts, log } = phone('granted', { register: async () => up });
    const registrar = createPhoneRegistrar(parts);

    expect(await registrar.register(true, 'me', false)).toBe('failed');
    up = true;
    expect(await registrar.register(true, 'me', false)).toBe('registered');
    expect(log.registered).toHaveLength(0);
  });

  it('keeps calls in order, so a late answer waits for the one before', async () => {
    const order: string[] = [];
    const { parts } = phone('granted', {
      register: async (p) => {
        order.push(`start ${p.pushToken.slice(0, 2)}`);
        await Promise.resolve();
        order.push(`end ${p.pushToken.slice(0, 2)}`);
        return true;
      },
    });
    const registrar = createPhoneRegistrar(parts);

    void registrar.register(true, 'me', false);
    await registrar.addressChanged('ef'.repeat(32), true, 'me');

    expect(order).toEqual(['start cd', 'end cd', 'start ef', 'end ef']);
  });

  it('does not register the phone again for the old person after forgetting it', async () => {
    const { parts, log } = phone('granted');
    const registrar = createPhoneRegistrar(parts);

    await registrar.register(true, 'me', false);
    await registrar.forget(true);
    await registrar.addressChanged(TOKEN, true, 'me');

    expect(log.registered).toHaveLength(1);
    expect(log.forgotten).toEqual([{ pushToken: TOKEN, signedIn: true }]);

    await registrar.register(false, 'visitor', false);
    expect(log.registered).toHaveLength(2);
  });
});
