import { checkPasswordChange, PASSWORD_MIN } from './password-check';

const good = { current: 'old-password', next: 'new-password', repeat: 'new-password' };

describe('checkPasswordChange', () => {
  it('lets a good change through', () => {
    expect(checkPasswordChange(good)).toBeUndefined();
  });

  it('asks for the current password first', () => {
    expect(checkPasswordChange({ ...good, current: '' })).toBe('missing');
  });

  it('needs at least 8 characters', () => {
    const short = 'a'.repeat(PASSWORD_MIN - 1);
    expect(checkPasswordChange({ ...good, next: short, repeat: short })).toBe('tooShort');
    const exact = 'a'.repeat(PASSWORD_MIN);
    expect(checkPasswordChange({ ...good, next: exact, repeat: exact })).toBeUndefined();
  });

  it('needs the new password typed the same twice, and different from the current one', () => {
    expect(checkPasswordChange({ ...good, repeat: 'new-passwrd' })).toBe('mismatch');
    expect(checkPasswordChange({ ...good, next: 'old-password', repeat: 'old-password' })).toBe(
      'same',
    );
  });
});
