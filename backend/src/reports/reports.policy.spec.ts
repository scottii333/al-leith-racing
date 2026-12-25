import type { Member } from '../auth/member.js';
import { ReportPolicy } from './reports.policy.js';

const trainer: Member = {
  id: 'p1',
  fullName: 'Trainer',
  role: 'trainer',
  isReview: false,
};
const owner: Member = {
  id: 'p2',
  fullName: 'Owner',
  role: 'owner',
  isReview: false,
};
const admin: Member = {
  id: 'p3',
  fullName: 'Admin',
  role: 'system_admin',
  isReview: false,
};
const someoneElse = 'p9';

describe('ReportPolicy', () => {
  const policy = new ReportPolicy();

  it('lets owners and trainers report, never the system admin (decision 0075)', () => {
    expect(policy.create(owner)).toBe(true);
    expect(policy.create(trainer)).toBe(true);
    expect(policy.create(admin)).toBe(false);
    expect(policy.create(null)).toBe(false);
  });

  it("lets only owners report a trainer's update, never their own", () => {
    const update = {
      kind: 'update',
      trainerId: trainer.id,
      postedBy: trainer.id,
    } as const;
    expect(policy.report(owner, update)).toBe(true);
    expect(policy.report(trainer, update)).toBe(false);
    expect(policy.report(admin, update)).toBe(false);
    // An owner who was a trainer keeps their old updates, which are still their own.
    expect(policy.report({ ...owner, id: trainer.id }, update)).toBe(false);
  });

  it("lets owners and trainers report someone else's comment, never their own", () => {
    const comment = { kind: 'comment', authorId: someoneElse } as const;
    expect(policy.report(owner, comment)).toBe(true);
    expect(policy.report(trainer, comment)).toBe(true);
    expect(policy.report(admin, comment)).toBe(false);
    expect(policy.report(owner, { kind: 'comment', authorId: owner.id })).toBe(
      false,
    );
    expect(
      policy.report(trainer, { kind: 'comment', authorId: trainer.id }),
    ).toBe(false);
  });

  it("lets owners and trainers report someone else's account, never their own", () => {
    const account = { kind: 'member', profileId: someoneElse } as const;
    expect(policy.report(owner, account)).toBe(true);
    expect(policy.report(trainer, account)).toBe(true);
    expect(policy.report(admin, account)).toBe(false);
    expect(policy.report(owner, { kind: 'member', profileId: owner.id })).toBe(
      false,
    );
    expect(
      policy.report(trainer, { kind: 'member', profileId: trainer.id }),
    ).toBe(false);
  });
});
