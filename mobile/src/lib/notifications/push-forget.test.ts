import { fakePhone as phone, TOKEN } from './fake-phone';
import { createPhoneRegistrar } from './push-registration';

describe('forget', () => {
  it('asks our server to forget a phone that said yes', async () => {
    const { parts, log } = phone('granted');

    expect(await createPhoneRegistrar(parts).forget(true)).toBe(true);
    expect(log.forgotten).toEqual([{ pushToken: TOKEN, signedIn: true }]);
  });

  // Notifications can be turned on again in the phone's Settings without the app being opened.
  it('asks our server to forget the phone also when notifications are switched off', async () => {
    const { parts, log } = phone('denied');

    expect(await createPhoneRegistrar(parts).forget(true)).toBe(true);
    expect(log.forgotten).toEqual([{ pushToken: TOKEN, signedIn: true }]);
  });

  it('never throws when the phone breaks', async () => {
    const { parts } = phone('granted', {
      address: async () => {
        throw new Error('x');
      },
    });

    expect(await createPhoneRegistrar(parts).forget(true)).toBe(false);
  });
});

describe('a sign-out our server never heard, with notifications switched off', () => {
  async function signedOutOffline() {
    let online = false;
    const made = phone('granted');
    made.parts.unregister = async (pushToken, signedIn) => {
      if (online) made.log.forgotten.push({ pushToken, signedIn });
      return online;
    };
    await createPhoneRegistrar(made.parts).register(true, 'me', false);
    made.turnOff();
    expect(await createPhoneRegistrar(made.parts).forget(true)).toBe(false);
    online = true;
    return made;
  }

  it('is sent again with no pass, also after the app was closed, and only once', async () => {
    const { parts, log } = await signedOutOffline();
    const reopened = createPhoneRegistrar(parts);

    expect(await reopened.register(false, 'visitor', false)).toBe('no-permission');
    await reopened.register(false, 'visitor', false);

    expect(log.forgotten).toEqual([{ pushToken: TOKEN, signedIn: false }]);
  });

  it('waits while the member’s sign-in may still come back', async () => {
    const { parts, log } = await signedOutOffline();
    parts.nobodySignedIn = async () => false;

    await createPhoneRegistrar(parts).register(false, 'visitor', false);

    expect(log.forgotten).toHaveLength(0);
  });

  it('is also resent when notifications were already off before anything was noted', async () => {
    let online = false;
    const { parts, log } = phone('denied');
    parts.unregister = async (pushToken, signedIn) => {
      if (online) log.forgotten.push({ pushToken, signedIn });
      return online;
    };
    await createPhoneRegistrar(parts).forget(true);
    online = true;

    await createPhoneRegistrar(parts).register(false, 'visitor', false);

    expect(log.forgotten).toEqual([{ pushToken: TOKEN, signedIn: false }]);
  });

  it('never forgets the phone of a member who is signed in, whatever the permission says', async () => {
    const { parts, log, turnOff } = phone('granted');
    const registrar = createPhoneRegistrar(parts);
    await registrar.register(true, 'me', false);
    turnOff();

    expect(await registrar.register(true, 'me', false)).toBe('no-permission');
    expect(log.forgotten).toHaveLength(0);
  });

  it('lets the same member register again in the same run, after their record was removed', async () => {
    const { parts, log, turnOff, turnOn } = phone('granted');
    const registrar = createPhoneRegistrar(parts);
    await registrar.register(true, 'me', false);
    turnOff();
    // Signed out with no forget step, as when Cognito cancels the pass.
    await registrar.register(false, 'visitor', false);
    turnOn();

    await registrar.register(true, 'me', false);

    expect(log.forgotten).toHaveLength(1);
    expect(log.registered).toHaveLength(2);
  });

  it('says nothing for a visitor’s phone that no member used', async () => {
    const { parts, log } = phone('denied');

    await createPhoneRegistrar(parts).register(false, 'visitor', false);

    expect(log.forgotten).toHaveLength(0);
  });
});
