import {
  afterReset,
  codeRequestError,
  createForgotRunner,
  resetOutcome,
  waitStartsAt,
} from './use-forgot-password';

jest.mock('@/lib/auth/cognito-reset', () => ({}));
jest.mock('@/lib/auth', () => ({}));

describe('codeRequestError', () => {
  it('shows nothing once the code is sent, and says why otherwise', () => {
    expect(codeRequestError('sent')).toBeUndefined();
    expect(codeRequestError('too-many')).toBe('signIn.errors.tooMany');
    expect(codeRequestError('network')).toBe('signIn.errors.network');
    expect(codeRequestError('unavailable')).toBe('signIn.errors.unavailable');
  });
});

describe('resetOutcome', () => {
  it('signs in, or sends to Sign in when only the password changed', () => {
    expect(resetOutcome('signed-in')).toBe('signed-in');
    expect(resetOutcome('changed')).toBe('changed');
  });

  it('names a wrong or expired code and a refused password', () => {
    expect(resetOutcome('wrong-code')).toBe('forgotPassword.errors.wrongCode');
    expect(resetOutcome('expired-code')).toBe('forgotPassword.errors.expiredCode');
    expect(resetOutcome('weak-password')).toBe('setPassword.weak');
    expect(resetOutcome('password-refused')).toBe('password.notAccepted');
    expect(resetOutcome('too-many')).toBe('signIn.errors.tooMany');
  });
});

describe('afterReset', () => {
  it("opens the members' area only when our API gives a session", async () => {
    const finish = jest.fn(() => Promise.resolve(undefined));
    await expect(afterReset('signed-in', finish)).resolves.toBe('signed-in');
    expect(finish).toHaveBeenCalled();
  });

  it('keeps that other phones may still be signed in, once our API gives a session', async () => {
    await expect(afterReset('others-stay', () => Promise.resolve(undefined))).resolves.toBe(
      'others-stay',
    );
    await expect(afterReset('others-stay', () => Promise.resolve('network'))).resolves.toBe(
      'changed',
    );
  });

  it('sends to Sign in when our API gives none, since the password is changed anyway', async () => {
    await expect(afterReset('signed-in', () => Promise.resolve('no-access'))).resolves.toBe(
      'changed',
    );
  });

  it('asks our API nothing when the reset itself did not sign in', async () => {
    const finish = jest.fn(() => Promise.resolve(undefined));
    await expect(afterReset('wrong-code', finish)).resolves.toBe('forgotPassword.errors.wrongCode');
    await expect(afterReset('changed', finish)).resolves.toBe('changed');
    expect(finish).not.toHaveBeenCalled();
  });
});

describe('waitStartsAt', () => {
  it('starts the wait when a code was sent, or when Cognito says too many', () => {
    expect(waitStartsAt('sent', 42)).toBe(42);
    expect(waitStartsAt('too-many', 42)).toBe(42);
  });

  it('starts no wait when the code could not be asked for, so the person can try again', () => {
    expect(waitStartsAt('network', 42)).toBeUndefined();
    expect(waitStartsAt('unavailable', 42)).toBeUndefined();
  });
});

describe('createForgotRunner', () => {
  function runner() {
    const working: (string | undefined)[] = [];
    const errors: (string | undefined)[] = [];
    const run = createForgotRunner(
      (work) => working.push(work),
      (error) => errors.push(error),
    );
    return { run, working, errors };
  }

  it('says which call is busy, clears the last message, and frees the screen after', async () => {
    const { run, working, errors } = runner();
    await expect(run('send', () => Promise.resolve('sent'))).resolves.toBe('sent');
    expect(working).toEqual(['send', undefined]);
    expect(errors).toEqual([undefined]);
  });

  it('sends one code for a double tap, and drops Save while a code is being sent', async () => {
    const { run } = runner();
    let finish: (answer: string) => void = () => undefined;
    const send = jest.fn(() => new Promise<string>((resolve) => (finish = resolve)));
    const saveCall = jest.fn(() => Promise.resolve('signed-in'));

    const first = run('send', send);
    const second = run('send', send);
    const save = run('save', saveCall);
    finish('sent');

    await expect(first).resolves.toBe('sent');
    await expect(second).resolves.toBeUndefined();
    await expect(save).resolves.toBeUndefined();
    expect(send).toHaveBeenCalledTimes(1);
    expect(saveCall).not.toHaveBeenCalled();
  });

  it('frees the screen even when a call fails', async () => {
    const { run, working } = runner();
    await expect(run('save', () => Promise.reject(new Error('offline')))).rejects.toThrow();
    expect(working).toEqual(['save', undefined]);
    await expect(run('send', () => Promise.resolve('sent'))).resolves.toBe('sent');
  });
});
