import { changeRoleSchema, fullNameSchema } from './profiles.schemas.js';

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
  it('needs a trainer for a trainer account, and never makes an admin', () => {
    const trainerId = '01938a52-7c00-7000-8000-000000000001';
    expect(
      changeRoleSchema.safeParse({ role: 'trainer', trainerId }).success,
    ).toBe(true);
    expect(changeRoleSchema.safeParse({ role: 'owner' }).success).toBe(true);
    expect(changeRoleSchema.safeParse({ role: 'trainer' }).success).toBe(false);
    expect(changeRoleSchema.safeParse({ role: 'system_admin' }).success).toBe(
      false,
    );
  });
});
