import { checkEmail, checkFullName, checkInvite, checkTrainerLink, tidyName } from './member-input';

describe('checkFullName', () => {
  it('accepts full names, in Latin or Arabic letters', () => {
    expect(checkFullName('Karl Burke')).toBeUndefined();
    expect(checkFullName('Xavier Thomas-Demeaulte')).toBeUndefined();
    expect(checkFullName('Damien de Watrigant')).toBeUndefined();
    expect(checkFullName('Khadija')).toBeUndefined();
    expect(checkFullName('خديجة')).toBeUndefined();
  });

  it('refuses an empty name, initials, digits and over-long names', () => {
    expect(checkFullName('   ')).toBe('nameMissing');
    expect(checkFullName('K Burke')).toBe('nameInitials');
    expect(checkFullName('K. Burke')).toBe('nameLetters');
    expect(checkFullName('Karl Burke 2')).toBe('nameLetters');
    expect(checkFullName('A'.repeat(81))).toBe('nameLong');
  });

  it('tidies spaces before saving', () => {
    expect(tidyName('  Karl   Burke ')).toBe('Karl Burke');
  });
});

describe('checkEmail', () => {
  it('accepts an address and refuses a missing or broken one', () => {
    expect(checkEmail('someone@example.com')).toBeUndefined();
    expect(checkEmail('')).toBe('emailMissing');
    expect(checkEmail('someone@example')).toBe('emailWrong');
    expect(checkEmail('some one@example.com')).toBe('emailWrong');
  });
});

describe('checkTrainerLink', () => {
  it('needs a trainer on the team only for a trainer account (R2)', () => {
    expect(checkTrainerLink('trainer', undefined)).toBe('trainerMissing');
    expect(checkTrainerLink('trainer', 'burke')).toBeUndefined();
    expect(checkTrainerLink('owner', undefined)).toBeUndefined();
  });
});

describe('checkInvite', () => {
  it('lists every problem in the order of the boxes', () => {
    expect(checkInvite({ name: '', email: 'x', role: 'trainer' })).toEqual([
      'nameMissing',
      'emailWrong',
      'trainerMissing',
    ]);
    expect(
      checkInvite({
        name: 'Karl Burke',
        email: 'someone@example.com',
        role: 'trainer',
        trainer: 'burke',
      }),
    ).toEqual([]);
  });
});
