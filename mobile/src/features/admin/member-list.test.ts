import type { Account } from '@/lib/api/members';
import type { Session } from '@/lib/session';

import {
  filterMembers,
  isSelf,
  mayChange,
  mayDelete,
  mayInviteAgain,
  memberView,
  sectionMembers,
  statusWords,
} from './member-list';

const admin: Account = {
  id: '01900000-0000-7000-8000-00000000000a',
  fullName: 'Angel Scott',
  email: 'appdev@example.com',
  role: 'system_admin',
  status: 'active',
};
const owner: Account = {
  id: '01900000-0000-7000-8000-00000000000b',
  fullName: 'Khadija Ali',
  email: 'appdev+owner@example.com',
  role: 'owner',
  status: 'invited',
};
const trainer: Account = {
  id: '01900000-0000-7000-8000-00000000000c',
  fullName: 'Karl Burke',
  email: 'appdev+trainer@example.com',
  role: 'trainer',
  status: 'invited',
};
const members = [trainer, admin, owner];
const signedIn: Session = { role: 'system_admin', userId: admin.id, fullName: 'Angel Scott' };

describe('filterMembers', () => {
  it('lists everyone A to Z, owners too', () => {
    expect(filterMembers(members, 'all', '')).toEqual([admin, trainer, owner]);
  });

  it('keeps one kind of account', () => {
    expect(filterMembers(members, 'trainer', '')).toEqual([trainer]);
    expect(filterMembers(members, 'owner', '')).toEqual([owner]);
  });

  it('matches the words typed against the name or the email', () => {
    expect(filterMembers(members, 'all', 'burke')).toEqual([trainer]);
    expect(filterMembers(members, 'all', 'appdev+owner')).toEqual([owner]);
    expect(filterMembers(members, 'trainer', 'khadija')).toEqual([]);
  });
});

describe('sectionMembers', () => {
  it('puts System admin first, then Owners, then Trainers', () => {
    expect(sectionMembers(members).map(({ section }) => section)).toEqual([
      'system_admin',
      'owner',
      'trainer',
    ]);
  });

  it('leaves out empty sections', () => {
    expect(sectionMembers([trainer]).map(({ section }) => section)).toEqual(['trainer']);
  });
});

describe('statusWords', () => {
  it('says Invited until the first sign-in and Removed after a removal, and nothing for the rest', () => {
    expect(statusWords(trainer)).toBe('admin.invited');
    expect(statusWords({ ...trainer, status: 'removed' })).toBe('admin.removed');
    expect(statusWords({ ...trainer, status: 'active' })).toBeUndefined();
  });
});

describe('isSelf', () => {
  it('is true only for the signed-in account, matched by its id', () => {
    expect(isSelf(admin, signedIn)).toBe(true);
    expect(isSelf(trainer, signedIn)).toBe(false);
    expect(isSelf(admin, undefined)).toBe(false);
  });

  it('does not take another account with the same name for the admin', () => {
    expect(isSelf({ ...trainer, fullName: 'Angel Scott' }, signedIn)).toBe(false);
  });
});

describe('mayChange (name, role and access alike)', () => {
  it('lets the admin change owners and trainers', () => {
    expect(mayChange(owner, signedIn)).toBe(true);
    expect(mayChange(trainer, signedIn)).toBe(true);
  });

  it('never the admin themselves, another admin, or a removed account', () => {
    expect(mayChange(admin, signedIn)).toBe(false);
    expect(mayChange({ ...admin, id: owner.id }, signedIn)).toBe(false);
    expect(mayChange({ ...trainer, status: 'removed' }, signedIn)).toBe(false);
    expect(mayChange({ ...owner, status: 'removed' }, signedIn)).toBe(false);
  });

  it("refuses the admin's own account even when another admin is signed in elsewhere", () => {
    const otherAdmin: Session = { role: 'system_admin', userId: owner.id };
    expect(mayChange(admin, otherAdmin)).toBe(false);
  });
});

describe('mayInviteAgain', () => {
  it('only for an owner or trainer who was invited and has not signed in yet', () => {
    expect(mayInviteAgain(trainer, signedIn)).toBe(true);
    expect(mayInviteAgain(owner, signedIn)).toBe(true);
    expect(mayInviteAgain({ ...trainer, status: 'active' }, signedIn)).toBe(false);
    expect(mayInviteAgain({ ...trainer, status: 'removed' }, signedIn)).toBe(false);
  });

  it('never for the admin themselves or another admin', () => {
    expect(mayInviteAgain({ ...admin, status: 'invited' }, signedIn)).toBe(false);
    const other: Account = { ...admin, id: owner.id, status: 'invited' };
    expect(mayInviteAgain(other, signedIn)).toBe(false);
  });
});

describe('mayDelete', () => {
  it('lets the admin delete owners and trainers, also after their access was removed', () => {
    expect(mayDelete(owner, signedIn)).toBe(true);
    expect(mayDelete(trainer, signedIn)).toBe(true);
    expect(mayDelete({ ...trainer, status: 'removed' }, signedIn)).toBe(true);
  });

  it('never the admin themselves or another admin', () => {
    expect(mayDelete(admin, signedIn)).toBe(false);
    expect(mayDelete({ ...admin, id: owner.id }, signedIn)).toBe(false);
    expect(mayDelete({ ...admin, id: owner.id, status: 'removed' }, signedIn)).toBe(false);
  });
});

describe('memberView', () => {
  it('shows the page once the account is known', () => {
    expect(memberView({ member: trainer, slow: false, failed: false })).toEqual({
      show: 'page',
      member: trainer,
    });
  });

  it('says "not found" for a made-up or unknown id', () => {
    expect(memberView({ member: null, slow: false, failed: false })).toEqual({
      show: 'not-found',
    });
  });

  it('keeps the shimmer for its minimum time, then the problem or nothing', () => {
    expect(memberView({ member: trainer, slow: true, failed: false }).show).toBe('shimmer');
    expect(memberView({ member: undefined, slow: false, failed: true }).show).toBe('problem');
    expect(memberView({ member: undefined, slow: false, failed: false }).show).toBe('quiet');
  });
});
