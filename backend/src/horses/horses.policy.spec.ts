import type { Member } from '../auth/member.js';
import { HorsePolicy } from './horses.policy.js';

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
const horse = { addedBy: trainer.id };
// A trainer the admin made an owner keeps their old horses, but no longer a trainer's say over them.
const formerTrainer: Member = { ...owner, id: trainer.id };

describe('HorsePolicy', () => {
  const policy = new HorsePolicy();

  it('lets only trainers add horses', () => {
    expect(policy.create(trainer)).toBe(true);
    expect(policy.create(owner)).toBe(false);
    expect(policy.create(admin)).toBe(false);
    expect(policy.create(null)).toBe(false);
  });

  it('lets only the trainer who added a horse edit it (issue #285)', () => {
    expect(policy.update(trainer, horse)).toBe(true);
    expect(policy.update(otherTrainer, horse)).toBe(false);
    expect(policy.update(owner, horse)).toBe(false);
    expect(policy.update(admin, horse)).toBe(false);
    expect(policy.update(formerTrainer, horse)).toBe(false);
  });

  it('lets only the trainer who added a horse remove it, owners and the admin not (issue #285)', () => {
    expect(policy.remove(trainer, horse)).toBe(true);
    expect(policy.remove(otherTrainer, horse)).toBe(false);
    expect(policy.remove(owner, horse)).toBe(false);
    expect(policy.remove(admin, horse)).toBe(false);
    expect(policy.remove(formerTrainer, horse)).toBe(false);
  });

  it('lets only the trainer who added a horse change its photo (decision 0089)', () => {
    expect(policy.photo(trainer, horse)).toBe(true);
    expect(policy.photo(otherTrainer, horse)).toBe(false);
    expect(policy.photo(owner, horse)).toBe(false);
    expect(policy.photo(admin, horse)).toBe(false);
    expect(policy.photo(formerTrainer, horse)).toBe(false);
  });
});
