import type { Member } from '../auth/member.js';
import { AdminPolicy } from './admin.policy.js';

const member = (role: Member['role']): Member => ({
  id: 'p1',
  fullName: 'Member',
  role,
  trainerId: role === 'trainer' ? 't1' : null,
});

describe('AdminPolicy', () => {
  it('lets only the system admin add or remove wins and race days', () => {
    const policy = new AdminPolicy();
    expect(policy.manage(member('system_admin'))).toBe(true);
    expect(policy.manage(member('owner'))).toBe(false);
    expect(policy.manage(member('trainer'))).toBe(false);
    expect(policy.manage(null)).toBe(false);
  });
});
