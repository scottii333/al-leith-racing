import type { Member } from '../auth/member.js';
import { ProfilePolicy } from './profiles.policy.js';

const admin: Member = {
  id: 'a1',
  fullName: 'Admin',
  role: 'system_admin',
  trainerId: null,
};
const owner: Member = {
  id: 'o1',
  fullName: 'Owner',
  role: 'owner',
  trainerId: null,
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
});
