import {
  acceptRulesSchema,
  changeRoleSchema,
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

describe('changeRoleSchema (R2)', () => {
  it('makes a trainer or an owner, never an admin', () => {
    expect(changeRoleSchema.parse({ role: 'trainer' })).toEqual({
      role: 'trainer',
    });
    expect(changeRoleSchema.safeParse({ role: 'owner' }).success).toBe(true);
    for (const role of ['system_admin', 'user', undefined])
      expect(changeRoleSchema.safeParse({ role }).success).toBe(false);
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
    });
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
