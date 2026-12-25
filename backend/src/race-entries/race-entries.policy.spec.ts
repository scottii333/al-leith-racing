import type { Member } from '../auth/member.js';
import { RaceEntryPolicy } from './race-entries.policy.js';

const trainer: Member = {
  id: 'p1',
  fullName: 'Trainer',
  role: 'trainer',
  isReview: false,
};
const otherTrainer: Member = { ...trainer, id: 'p2' };
const owner: Member = {
  id: 'p3',
  fullName: 'Owner',
  role: 'owner',
  isReview: false,
};
const admin: Member = {
  id: 'p4',
  fullName: 'Admin',
  role: 'system_admin',
  isReview: false,
};
// The trainer's own account is the one a race is entered under (decision 0063).
const entry = { trainerId: trainer.id };
// A trainer the admin made an owner keeps their old races, but no longer a trainer's say over them.
const formerTrainer: Member = { ...owner, id: trainer.id };

describe('RaceEntryPolicy', () => {
  const policy = new RaceEntryPolicy();

  it('lets only trainers add races (R7)', () => {
    expect(policy.create(trainer)).toBe(true);
    expect(policy.create(owner)).toBe(false);
    expect(policy.create(admin)).toBe(false);
    expect(policy.create(formerTrainer)).toBe(false);
    expect(policy.create(null)).toBe(false);
  });

  it('lets only the trainer who entered a race remove it (decision 2)', () => {
    expect(policy.delete(trainer, entry)).toBe(true);
    expect(policy.delete(otherTrainer, entry)).toBe(false);
    expect(policy.delete(owner, entry)).toBe(false);
    expect(policy.delete(admin, entry)).toBe(false);
    expect(policy.delete(formerTrainer, entry)).toBe(false);
  });

  it('lets only the trainer who entered a race edit it (issue #284)', () => {
    expect(policy.update(trainer, entry)).toBe(true);
    expect(policy.update(otherTrainer, entry)).toBe(false);
    expect(policy.update(owner, entry)).toBe(false);
    expect(policy.update(admin, entry)).toBe(false);
    expect(policy.update(formerTrainer, entry)).toBe(false);
  });
});
