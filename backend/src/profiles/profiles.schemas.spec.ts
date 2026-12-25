import {
  acceptRulesSchema,
  accountsPageSchema,
  fullNameSchema,
  inviteSchema,
} from './profiles.schemas.js';

describe('fullNameSchema (R13, facts only)', () => {
  it('keeps full names in any alphabet, tidied', () => {
    expect(fullNameSchema.parse('  Karl   Burke ')).toBe('Karl Burke');
    expect(fullNameSchema.parse('محمد بن راشد')).toBe('محمد بن راشد');
    expect(fullNameSchema.parse("Aidan O'Brien-Smith")).toBe(
      "Aidan O'Brien-Smith",
    );
  });

  it('refuses initials, dots, digits, nothing and over 80 letters', () => {
    for (const name of [
      'K Burke',
      'K. Burke',
      'Karl Burke 2',
      '   ',
      'a'.repeat(81),
    ]) {
      expect(fullNameSchema.safeParse(name).success).toBe(false);
    }
  });
});

describe('inviteSchema (R14, decision 0063)', () => {
  const invite = {
    role: 'trainer',
    fullName: 'Karl Burke',
    email: 'Karl@Example.com',
  };

  it('asks only a full name, an email and a role, and keeps nothing else', () => {
    expect(
      inviteSchema.parse({ ...invite, trainerId: 'team-place', photo: 'x' }),
    ).toEqual({
      role: 'trainer',
      fullName: 'Karl Burke',
      email: 'karl@example.com',
      isReview: false,
    });
  });

  it('takes the review mark only as a real yes, never a word or a number (decision 0125)', () => {
    expect(inviteSchema.parse({ ...invite, isReview: true }).isReview).toBe(
      true,
    );
    for (const isReview of ['true', 1, null])
      expect(inviteSchema.safeParse({ ...invite, isReview }).success).toBe(
        false,
      );
  });

  it('never invites an admin, and needs every box', () => {
    expect(
      inviteSchema.safeParse({ ...invite, role: 'system_admin' }).success,
    ).toBe(false);
    for (const box of ['role', 'fullName', 'email'])
      expect(
        inviteSchema.safeParse({ ...invite, [box]: undefined }).success,
      ).toBe(false);
  });
});

describe('acceptRulesSchema (decision 0076)', () => {
  it('takes only a whole, positive version number', () => {
    expect(acceptRulesSchema.parse({ version: 1, extra: true })).toEqual({
      version: 1,
    });
    for (const version of [0, -1, 1.5, '1', null, 40_000, undefined])
      expect(acceptRulesSchema.safeParse({ version }).success).toBe(false);
  });
});

describe('accountsPageSchema', () => {
  it('holds up to 100 accounts a page, 100 when no limit is asked', () => {
    expect(accountsPageSchema.parse({}).limit).toBe(100);
    expect(accountsPageSchema.parse({ limit: '25' }).limit).toBe(25);
    expect(accountsPageSchema.safeParse({ limit: 101 }).success).toBe(false);
    expect(accountsPageSchema.safeParse({ limit: 0 }).success).toBe(false);
  });

  it('takes only an account id after the last one seen', () => {
    const id = '0190e5a0-0000-7000-8000-000000000001';
    expect(accountsPageSchema.parse({ after: id }).after).toBe(id);
    expect(accountsPageSchema.safeParse({ after: 'x' }).success).toBe(false);
  });
});
