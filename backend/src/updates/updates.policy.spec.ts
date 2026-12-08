import type { Member } from '../auth/member.js';
import { UpdateCommentPolicy, UpdatePolicy } from './updates.policy.js';

const trainer: Member = {
  id: 'p1',
  fullName: 'Trainer',
  role: 'trainer',
  trainerId: 't1',
};
const otherTrainer: Member = { ...trainer, id: 'p2', trainerId: 't2' };
const owner: Member = {
  id: 'p3',
  fullName: 'Owner',
  role: 'owner',
  trainerId: null,
};
const admin: Member = {
  id: 'p4',
  fullName: 'Admin',
  role: 'system_admin',
  trainerId: null,
};
const update = { trainerId: 't1' };

describe('UpdatePolicy', () => {
  const policy = new UpdatePolicy();

  it('lets the trainer who posted and the admin remove an update, never an owner (decision 2)', () => {
    expect(policy.delete(trainer, update)).toBe(true);
    expect(policy.delete(admin, update)).toBe(true);
    expect(policy.delete(owner, update)).toBe(false);
    expect(policy.delete(otherTrainer, update)).toBe(false);
  });

  it('shows "Seen by" only to the trainer who posted (R5)', () => {
    expect(policy.seeViews(trainer, update)).toBe(true);
    expect(policy.seeViews(owner, update)).toBe(false);
    expect(policy.seeViews(admin, update)).toBe(false);
  });
});

describe('UpdateCommentPolicy', () => {
  it('lets the author and the admin remove a comment (decision 2)', () => {
    const policy = new UpdateCommentPolicy();
    const comment = { profileId: owner.id };
    expect(policy.delete(owner, comment)).toBe(true);
    expect(policy.delete(admin, comment)).toBe(true);
    expect(policy.delete(trainer, comment)).toBe(false);
  });
});
