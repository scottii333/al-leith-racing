import choices from '../../../../backend/samples/choices.json';

import { checkEmail, checkFullName, checkInvite, INVITE_ROLES, tidyName } from './member-input';

it('offers the roles our server lets the admin invite', () => {
  expect([...INVITE_ROLES].sort()).toEqual([...choices.invitedRoles].sort());
});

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

  it('accepts a two-letter word and a letter with a mark inside a longer word', () => {
    expect(checkFullName('Jo Smith')).toBeUndefined();
    expect(checkFullName('Jose\u0301 Lopez')).toBeUndefined();
    expect(
      checkFullName('\u062E\u062F\u064A\u062C\u0629 \u0628\u0650\u0646\u062A'),
    ).toBeUndefined();
  });

  it('refuses a word that is one letter with a separate mark, as our server does', () => {
    // Arabic "khadija" and a ba with a kasra, then an e with a separate acute accent.
    expect(checkFullName('\u062E\u062F\u064A\u062C\u0629 \u0628\u0650')).toBe('nameInitials');
    expect(checkFullName('e\u0301 Lopez')).toBe('nameInitials');
    expect(checkFullName('\u00E9 Lopez')).toBe('nameInitials');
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
    // The server refuses these, so the app does too (backend emailSchema).
    expect(checkEmail('a@b.c')).toBe('emailWrong');
    expect(checkEmail('a@sub_domain.com')).toBe('emailWrong');
    expect(checkEmail('a..b@example.com')).toBe('emailWrong');
    expect(checkEmail('appdev+owner@midline-investment.com')).toBeUndefined();
    expect(checkEmail(`${'a'.repeat(116)}@example.com`)).toBeUndefined();
    expect(checkEmail(`${'a'.repeat(117)}@example.com`)).toBe('emailWrong');
  });
});

describe('checkInvite', () => {
  const form = { name: 'Karl Burke', email: 'someone@example.com', isReview: false } as const;

  it('lists every problem in the order of the boxes', () => {
    expect(checkInvite({ ...form, name: '', email: 'x', role: 'trainer' })).toEqual([
      'nameMissing',
      'emailWrong',
    ]);
  });

  it('needs only the full name and email, for a trainer as for an owner (decision 0063)', () => {
    expect(checkInvite({ ...form, role: 'trainer' })).toEqual([]);
    expect(checkInvite({ ...form, name: 'Khadija Ahmed', role: 'owner' })).toEqual([]);
  });
});
