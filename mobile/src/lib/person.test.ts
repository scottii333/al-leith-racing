import { personKey, personOf, samePerson } from './person';

describe('the signed-in person', () => {
  it('is the trainer for a trainer, and the member by account id for an owner or the admin', () => {
    expect(personOf({ role: 'trainer', trainerKey: 'burke' })).toEqual({
      kind: 'trainer',
      key: 'burke',
    });
    expect(personOf({ role: 'owner', fullName: 'Khadija', userId: 'u-1' })).toEqual({
      kind: 'member',
      id: 'u-1',
      name: 'Khadija',
    });
  });

  it('is nobody when signed out or when the pass has no account id', () => {
    expect(personOf(undefined)).toBeUndefined();
    expect(personOf({ role: 'system_admin' })).toBeUndefined();
  });

  it('tells people apart, even a trainer key and an account id that look alike', () => {
    const trainer = { kind: 'trainer', key: 'burke' } as const;
    const member = { kind: 'member', id: 'burke' } as const;
    expect(personKey(trainer)).not.toBe(personKey(member));
    expect(samePerson(trainer, { kind: 'trainer', key: 'burke' })).toBe(true);
    expect(samePerson(trainer, member)).toBe(false);
    expect(samePerson(undefined, trainer)).toBe(false);
  });
});
