import { sessionFromProfile } from '@/lib/auth/profile';

const me = (fields: Record<string, unknown>) => ({
  id: 'profile-1',
  fullName: 'Angel Scott De Leon',
  email: 'person@example.com',
  status: 'active',
  trainer: null,
  ...fields,
});

describe('sessionFromProfile', () => {
  it.each(['owner', 'system_admin'] as const)('lets in a %s with their name and id', (role) => {
    expect(sessionFromProfile(me({ role }))).toEqual({
      kind: 'member',
      session: { role, fullName: 'Angel Scott De Leon', userId: 'profile-1' },
      profileId: 'profile-1',
    });
  });

  it('lets in a trainer who is on the team, as that trainer', () => {
    const trainer = { id: 't1', slug: 'burke', fullName: 'Karl Burke' };
    expect(sessionFromProfile(me({ role: 'trainer', trainer }))).toEqual({
      kind: 'member',
      session: { role: 'trainer', trainerKey: 'burke' },
      profileId: 'profile-1',
    });
  });

  it.each([
    ['a trainer not on the team', me({ role: 'trainer', trainer: { slug: 'someone' } })],
    ['a trainer without a trainer', me({ role: 'trainer' })],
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
