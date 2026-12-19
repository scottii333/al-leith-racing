import { accountProfileChoice } from './account-profile-view';

const KARL = { id: '01900000-0000-7000-8000-00000000000c', name: 'Karl Burke' };
const ANTONIO = { id: '01900000-0000-7000-8000-00000000000d', name: 'Antonio Cintra' };
const owner = { role: 'owner' as const, userId: '01900000-0000-7000-8000-0000000000aa' };
const admin = { role: 'system_admin' as const, userId: '01900000-0000-7000-8000-0000000000ab' };
const karl = { role: 'trainer' as const, userId: KARL.id, fullName: KARL.name };
const loaded = { ownName: 'Someone', trainers: [ANTONIO, KARL], trainerState: 'ready' as const };

describe('accountProfileChoice', () => {
  it("shows owners and the admin any trainer account's profile from the list", () => {
    expect(accountProfileChoice({ ...loaded, key: KARL.id, session: owner })).toEqual({
      show: 'profile',
      account: KARL,
    });
    expect(accountProfileChoice({ ...loaded, key: ANTONIO.id, session: admin })).toEqual({
      show: 'profile',
      account: ANTONIO,
    });
  });

  it('shows a trainer their own profile, under their own name, without the list', () => {
    const own = { ownName: 'Karl Burke', trainers: undefined, trainerState: 'quiet' as const };
    expect(accountProfileChoice({ ...own, key: KARL.id, session: karl })).toEqual({
      show: 'profile',
      account: KARL,
    });
  });

  it('never shows a trainer another trainer (R3)', () => {
    expect(accountProfileChoice({ ...loaded, key: ANTONIO.id, session: karl })).toEqual({
      show: 'not-found',
    });
  });

  it('is not found for a Team page key, a made-up id or an account not in the list', () => {
    const other = '01900000-0000-7000-8000-0000000000ff';
    for (const key of ['burke', 'cintra', other, undefined, [KARL.id]]) {
      expect(accountProfileChoice({ ...loaded, key, session: owner }).show).toBe('not-found');
    }
  });

  it('is not found when signed out', () => {
    expect(accountProfileChoice({ ...loaded, key: KARL.id, session: undefined }).show).toBe(
      'not-found',
    );
  });

  it('waits while the list loads: nothing at first, then the shimmer, or the problem', () => {
    const waiting = { ownName: '', trainers: undefined, key: KARL.id, session: owner };
    for (const trainerState of ['quiet', 'shimmer', 'problem'] as const) {
      expect(accountProfileChoice({ ...waiting, trainerState }).show).toBe(trainerState);
    }
  });

  it('shows the profile as soon as the account is in the list, even while the shimmer stays', () => {
    const choice = accountProfileChoice({
      ...loaded,
      trainerState: 'shimmer',
      key: KARL.id,
      session: owner,
    });
    expect(choice.show).toBe('profile');
  });
});

describe('accountProfileChoice photo', () => {
  it("carries a trainer's own photo, and a listed trainer's, into the profile", () => {
    const withPhoto = { ...karl, photoUrl: 'https://c.test/k.jpg?s=1' };
    expect(accountProfileChoice({ ...loaded, key: KARL.id, session: withPhoto })).toEqual({
      show: 'profile',
      account: { ...KARL, name: 'Someone', photoUrl: withPhoto.photoUrl },
    });
    const listed = { ...KARL, photoUrl: 'https://c.test/k2.jpg' };
    expect(
      accountProfileChoice({ ...loaded, trainers: [listed], key: KARL.id, session: owner }),
    ).toEqual({ show: 'profile', account: listed });
  });
});
