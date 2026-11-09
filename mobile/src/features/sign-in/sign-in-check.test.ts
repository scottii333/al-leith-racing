import { checkSignInDetails, EMAIL_MAX, PASSWORD_MAX } from '@/features/sign-in/sign-in-check';

describe('checkSignInDetails', () => {
  it('accepts an email and password, tidying the email', () => {
    expect(checkSignInDetails('  Khadija@Example.com ', '1234567890')).toEqual({
      ok: true,
      email: 'khadija@example.com',
    });
  });

  it('asks for a real-looking email', () => {
    expect(checkSignInDetails('', 'x')).toEqual({ ok: false, problem: 'email' });
    expect(checkSignInDetails('khadija', 'x')).toEqual({ ok: false, problem: 'email' });
    expect(checkSignInDetails('a@b', 'x')).toEqual({ ok: false, problem: 'email' });
    expect(checkSignInDetails(`${'a'.repeat(EMAIL_MAX)}@x.com`, 'x')).toEqual({
      ok: false,
      problem: 'email',
    });
  });

  it('asks for a password', () => {
    expect(checkSignInDetails('a@b.com', '')).toEqual({ ok: false, problem: 'password' });
    expect(checkSignInDetails('a@b.com', 'x'.repeat(PASSWORD_MAX + 1))).toEqual({
      ok: false,
      problem: 'password',
    });
  });
});
