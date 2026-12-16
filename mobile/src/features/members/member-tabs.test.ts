import type { Session } from '@/lib/session';

import { isMembersStart, memberTabs } from './member-tabs';

describe('memberTabs', () => {
  it('gives owners and the admin Trainers in the middle and no +', () => {
    const owner: Session = { role: 'owner', userId: 'u-1' };
    const admin: Session = { role: 'system_admin', userId: 'u-2' };
    const menu = ['home', 'races', 'trainers', 'horses', 'account'];
    expect(memberTabs(owner)).toEqual(menu);
    expect(memberTabs(admin)).toEqual(menu);
  });

  it('gives trainers the + in the middle and no Trainers tab', () => {
    const trainer: Session = { role: 'trainer', userId: 'u-3' };
    expect(memberTabs(trainer)).toEqual(['home', 'races', 'new-update', 'horses', 'account']);
  });
});

describe('isMembersStart', () => {
  it('is true only on Updates with nothing opened on top', () => {
    expect(isMembersStart(['members', '(home)', 'home'])).toBe(true);
  });

  it('is false on a page opened in Updates, on another tab, and outside the members area', () => {
    expect(isMembersStart(['members', '(home)', 'post', '[key]'])).toBe(false);
    expect(isMembersStart(['members', '(home)', 'comments', '[key]'])).toBe(false);
    expect(isMembersStart(['members', '(horses)', 'horses'])).toBe(false);
    expect(isMembersStart(['members', '(races)', 'races'])).toBe(false);
    expect(isMembersStart(['(tabs)', 'home'])).toBe(false);
  });
});
