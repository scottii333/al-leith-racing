import { codeRequestError, resetOutcome } from './use-forgot-password';

jest.mock('@/lib/auth/cognito-reset', () => ({}));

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
