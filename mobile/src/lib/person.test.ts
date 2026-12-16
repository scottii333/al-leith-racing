import { opensProfile, personKey, personOf, samePerson } from './person';

describe('the signed-in person', () => {
  it('is the account by its id for every role, a trainer included (decision 0063)', () => {
    expect(personOf({ role: 'trainer', fullName: 'Karl Burke', userId: 'u-2' })).toEqual({
      id: 'u-2',
      name: 'Karl Burke',
      role: 'trainer',
    });
    expect(personOf({ role: 'owner', fullName: 'Khadija', userId: 'u-1' })).toEqual({
      id: 'u-1',
      name: 'Khadija',
      role: 'owner',
    });
  });

  it('is nobody when signed out', () => {
    expect(personOf(undefined)).toBeUndefined();
  });

  it('tells people apart by their account, whatever name they show', () => {
    const khadija = { id: 'u-1', name: 'Khadija' };
    expect(personKey(khadija)).toBe('u-1');
    expect(samePerson(khadija, { id: 'u-1' })).toBe(true);
    expect(samePerson(khadija, { id: 'u-2', name: 'Khadija' })).toBe(false);
    expect(samePerson(undefined, khadija)).toBe(false);
  });
});

describe('opensProfile', () => {
  const karl = { id: 'u-2', name: 'Karl Burke', role: 'trainer' } as const;
  const khadija = { id: 'u-1', name: 'Khadija', role: 'owner' } as const;

  it("opens a trainer's profile for owners and the admin", () => {
    expect(opensProfile(karl, { role: 'owner', userId: 'u-1' })).toBe(true);
    expect(opensProfile(karl, { role: 'system_admin', userId: 'u-9' })).toBe(true);
  });

  it('lets a trainer open only their own (R3)', () => {
    expect(opensProfile(karl, { role: 'trainer', userId: 'u-2' })).toBe(true);
    expect(opensProfile(karl, { role: 'trainer', userId: 'u-3' })).toBe(false);
  });

  it('never opens a profile for an owner, the admin, an unknown role, or while signed out', () => {
    expect(opensProfile(khadija, { role: 'owner', userId: 'u-1' })).toBe(false);
    expect(
      opensProfile({ id: 'u-9', role: 'system_admin' }, { role: 'owner', userId: 'u-1' }),
    ).toBe(false);
    expect(opensProfile({ id: 'u-2' }, { role: 'owner', userId: 'u-1' })).toBe(false);
    expect(opensProfile(karl, undefined)).toBe(false);
  });
});
