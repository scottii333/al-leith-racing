import { sessionFromClaims } from '@/lib/auth/claims';

describe('sessionFromClaims', () => {
  it('lets an owner in with their name', () => {
    expect(sessionFromClaims({ app_role: 'owner', full_name: 'Khadija' })).toEqual({
      kind: 'member',
      session: { role: 'owner', fullName: 'Khadija', userId: undefined },
    });
  });

  it("keeps an owner's account id, so a trainer can see who watched", () => {
    const sub = '6f1c2a0e-1111-4222-8333-944455556666';
    expect(sessionFromClaims({ app_role: 'owner', full_name: 'Khadija', sub })).toEqual({
      kind: 'member',
      session: { role: 'owner', fullName: 'Khadija', userId: sub },
    });
  });

  it('lets the system admin in', () => {
    expect(sessionFromClaims({ app_role: 'system_admin', full_name: null })).toEqual({
      kind: 'member',
      session: { role: 'system_admin', fullName: undefined, userId: undefined },
    });
  });

  it('lets a trainer in, linked to their place on the team', () => {
    expect(sessionFromClaims({ app_role: 'trainer', trainer_key: 'burke' })).toEqual({
      kind: 'member',
      session: { role: 'trainer', trainerKey: 'burke' },
    });
  });

  it('refuses a trainer whose trainer is not on the team', () => {
    expect(sessionFromClaims({ app_role: 'trainer', trainer_key: 'nobody' })).toEqual({
      kind: 'no-access',
    });
    expect(sessionFromClaims({ app_role: 'trainer' })).toEqual({ kind: 'no-access' });
  });

  it('refuses an account that has no role yet', () => {
    expect(sessionFromClaims({ app_role: 'user' })).toEqual({ kind: 'no-access' });
  });

  it('refuses anything unexpected', () => {
    expect(sessionFromClaims(undefined)).toEqual({ kind: 'no-access' });
    expect(sessionFromClaims({})).toEqual({ kind: 'no-access' });
    expect(sessionFromClaims({ app_role: 'admin' })).toEqual({ kind: 'no-access' });
    expect(sessionFromClaims({ role: 'authenticated' })).toEqual({ kind: 'no-access' });
  });
});
