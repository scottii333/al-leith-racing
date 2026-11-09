import { sessionFromClaims } from '@/lib/auth/claims';

describe('sessionFromClaims', () => {
  it('lets an owner in with their name', () => {
    expect(sessionFromClaims({ app_role: 'owner', full_name: 'Khadija' })).toEqual({
      kind: 'member',
      session: { role: 'owner', fullName: 'Khadija' },
    });
  });

  it('lets the system admin in', () => {
    expect(sessionFromClaims({ app_role: 'system_admin', full_name: null })).toEqual({
      kind: 'member',
      session: { role: 'system_admin', fullName: undefined },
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
