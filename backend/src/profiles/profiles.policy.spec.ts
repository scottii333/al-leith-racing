import type { Member } from '../auth/member.js';
import { ProfilePolicy } from './profiles.policy.js';

const admin: Member = {
  id: 'a1',
  fullName: 'Admin',
  role: 'system_admin',
  isReview: false,
};
const owner: Member = {
  id: 'o1',
  fullName: 'Owner',
  role: 'owner',
  isReview: false,
};

describe('ProfilePolicy', () => {
  const policy = new ProfilePolicy();

  it('lets the admin manage other members, never themselves or another admin', () => {
    expect(policy.manage(admin, { id: 'o1', role: 'owner' })).toBe(true);
    expect(policy.manage(admin, { id: 'a1', role: 'system_admin' })).toBe(
      false,
    );
    expect(policy.manage(admin, { id: 'a2', role: 'system_admin' })).toBe(
      false,
    );
    expect(policy.manage(owner, { id: 't1', role: 'trainer' })).toBe(false);
  });

  it('lets owners and the admin list the trainer accounts, never a trainer (R3)', () => {
    const trainer: Member = {
      id: 't1',
      fullName: 'Trainer',
      role: 'trainer',
      isReview: false,
    };
    expect(policy.listTrainers(owner)).toBe(true);
    expect(policy.listTrainers(admin)).toBe(true);
    expect(policy.listTrainers(trainer)).toBe(false);
    expect(policy.listTrainers(null)).toBe(false);
  });
});
