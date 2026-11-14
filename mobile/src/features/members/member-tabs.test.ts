import type { Session } from '@/lib/session';

import { memberTabs } from './member-tabs';

describe('memberTabs', () => {
  it('gives owners and the admin Trainers in the middle and no +', () => {
    const owner: Session = { role: 'owner' };
    const admin: Session = { role: 'system_admin' };
    const menu = ['home', 'races', 'trainers', 'horses', 'account'];
    expect(memberTabs(owner)).toEqual(menu);
    expect(memberTabs(admin)).toEqual(menu);
  });

  it('gives trainers the + in the middle and no Trainers tab', () => {
    const trainer: Session = { role: 'trainer', trainerKey: 'burke' };
    expect(memberTabs(trainer)).toEqual(['home', 'races', 'new-update', 'horses', 'account']);
  });
});
