import { afterReset, codeRequestError, resetOutcome } from './use-forgot-password';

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
    expect(resetOutcome('too-many')).toBe('signIn.errors.tooMany');
  });
});

describe('afterReset', () => {
  it("opens the members' area only when our API gives a session", async () => {
    const finish = jest.fn(() => Promise.resolve(undefined));
    await expect(afterReset('signed-in', finish)).resolves.toBe('signed-in');
    expect(finish).toHaveBeenCalled();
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
