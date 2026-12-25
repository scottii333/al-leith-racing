import type { Member } from '../auth/member.js';
import { HorseWinPolicy } from './horse-wins.policy.js';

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

describe('HorseWinPolicy (decision 0088)', () => {
  const policy = new HorseWinPolicy();

  it('lets only the trainer who added the horse write its wins, never a second trainer, an owner or the admin', () => {
    expect(policy.write(trainer, horse)).toBe(true);
    expect(policy.write(otherTrainer, horse)).toBe(false);
    expect(policy.write(owner, horse)).toBe(false);
    expect(policy.write(admin, horse)).toBe(false);
    expect(policy.write(formerTrainer, horse)).toBe(false);
  });
});
