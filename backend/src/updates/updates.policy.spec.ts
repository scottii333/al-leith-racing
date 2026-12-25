import type { Member } from '../auth/member.js';
import { UpdateCommentPolicy, UpdatePolicy } from './updates.policy.js';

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
// The trainer's own account is the one an update is posted under (decision 0063).
const update = { trainerId: trainer.id };
// A trainer the admin made an owner keeps their old updates, but no longer a trainer's say over them.
const formerTrainer: Member = { ...owner, id: trainer.id };

describe('UpdatePolicy', () => {
  const policy = new UpdatePolicy();

  it('lets the trainer who posted and the admin remove an update, never an owner (decision 2)', () => {
    expect(policy.delete(trainer, update)).toBe(true);
    expect(policy.delete(admin, update)).toBe(true);
    expect(policy.delete(owner, update)).toBe(false);
    expect(policy.delete(otherTrainer, update)).toBe(false);
    expect(policy.delete(formerTrainer, update)).toBe(false);
  });

  it('lets only the trainer who posted edit an update, never the admin or an owner (decision 0085)', () => {
    expect(policy.edit(trainer, update)).toBe(true);
    expect(policy.edit(admin, update)).toBe(false);
    expect(policy.edit(owner, update)).toBe(false);
    expect(policy.edit(otherTrainer, update)).toBe(false);
    expect(policy.edit(formerTrainer, update)).toBe(false);
  });

  it('gives the number of new updates to owners and the admin, never a trainer (issue #296)', () => {
    expect(policy.countUnseen(owner)).toBe(true);
    expect(policy.countUnseen(admin)).toBe(true);
    expect(policy.countUnseen(trainer)).toBe(false);
    expect(policy.countUnseen(null)).toBe(false);
  });

  it('shows "Seen by" only to the trainer who posted (R5)', () => {
    expect(policy.seeViews(trainer, update)).toBe(true);
    expect(policy.seeViews(owner, update)).toBe(false);
    expect(policy.seeViews(admin, update)).toBe(false);
    expect(policy.seeViews(formerTrainer, update)).toBe(false);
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

  it('lets only the author edit a comment, never the admin (issue #287)', () => {
    const policy = new UpdateCommentPolicy();
    const comment = { profileId: owner.id };
    expect(policy.edit(owner, comment)).toBe(true);
    expect(policy.edit(admin, comment)).toBe(false);
    expect(policy.edit(trainer, comment)).toBe(false);
  });
});
