import { checkNewPassword, checkPasswordChange, PASSWORD_MIN } from './password-check';

const good = { current: 'old-password-1', next: 'new-password-1', repeat: 'new-password-1' };

describe('checkPasswordChange', () => {
  it('lets a good change through', () => {
    expect(checkPasswordChange(good)).toBeUndefined();
  });

  it('asks for the current password first', () => {
    expect(checkPasswordChange({ ...good, current: '' })).toBe('missing');
  });

  it('needs the new password typed the same twice, and different from the current one', () => {
    expect(checkPasswordChange({ ...good, repeat: 'new-passwrd-1' })).toBe('mismatch');
    expect(checkPasswordChange({ ...good, next: 'old-password-1', repeat: 'old-password-1' })).toBe(
      'same',
    );
  });
});

describe('checkNewPassword', () => {
  it('needs at least 12 characters, the rule of our Cognito account list', () => {
    expect(PASSWORD_MIN).toBe(12);
    const short = 'a'.repeat(PASSWORD_MIN - 1);
    expect(checkNewPassword(short, short)).toBe('tooShort');
    const exact = 'a'.repeat(PASSWORD_MIN);
    expect(checkNewPassword(exact, exact)).toBeUndefined();
  });

  it('counts an emoji as one character, as Cognito does', () => {
    const sixEmoji = '😀'.repeat(6);
    expect(checkNewPassword(sixEmoji, sixEmoji)).toBe('tooShort');
    const twelveEmoji = '😀'.repeat(PASSWORD_MIN);
    expect(checkNewPassword(twelveEmoji, twelveEmoji)).toBeUndefined();
  });

  it('needs the same password typed twice', () => {
    expect(checkNewPassword('new-password-1', 'new-password-2')).toBe('mismatch');
  });
});
