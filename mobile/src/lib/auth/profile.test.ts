import { sessionFromProfile } from '@/lib/auth/profile';

const me = (fields: Record<string, unknown>) => ({
  id: 'profile-1',
  fullName: 'Angel Scott De Leon',
  email: 'person@example.com',
  status: 'active',
  ...fields,
});

describe('sessionFromProfile', () => {
  it.each(['owner', 'system_admin', 'trainer'] as const)(
    'lets in a %s with their name and id',
    (role) => {
      expect(sessionFromProfile(me({ role }))).toEqual({
        kind: 'member',
        session: { role, fullName: 'Angel Scott De Leon', userId: 'profile-1' },
        profileId: 'profile-1',
      });
    },
  );

  it('lets in a trainer by their own account, with no place on the Team page (decision 0063)', () => {
    expect(
      sessionFromProfile(me({ role: 'trainer', fullName: 'Karl Burke', id: 'acct-9' })),
    ).toEqual({
      kind: 'member',
      session: { role: 'trainer', fullName: 'Karl Burke', userId: 'acct-9' },
      profileId: 'acct-9',
    });
  });

  it('ignores a Team page link an old answer may still carry', () => {
    const trainer = { id: 't1', slug: 'burke', fullName: 'Karl Burke' };
    expect(sessionFromProfile(me({ role: 'trainer', trainer }))).toEqual({
      kind: 'member',
      session: { role: 'trainer', fullName: 'Angel Scott De Leon', userId: 'profile-1' },
      profileId: 'profile-1',
    });
  });

  it.each([
    ['a removed trainer', me({ role: 'trainer', status: 'removed' })],
    ['a trainer answer without an id', me({ role: 'trainer', id: '' })],
    ['an account with no access yet', me({ role: 'user' })],
    ['a removed account', me({ role: 'owner', status: 'removed' })],
    ['an answer without an id', me({ role: 'owner', id: undefined })],
    ['an unknown role', me({ role: 'admin' })],
    ['an answer that is not a profile', 'hello'],
    ['no answer', null],
  ])('keeps out %s', (_, profile) => {
    expect(sessionFromProfile(profile)).toEqual({ kind: 'no-access' });
  });
});
