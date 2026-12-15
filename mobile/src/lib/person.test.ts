import { personKey, personOf, samePerson } from './person';

describe('the signed-in person', () => {
  it('is the member by account id for every role, a trainer included (decision 0063)', () => {
    expect(personOf({ role: 'trainer', fullName: 'Karl Burke', userId: 'u-2' })).toEqual({
      kind: 'member',
      id: 'u-2',
      name: 'Karl Burke',
    });
    expect(personOf({ role: 'owner', fullName: 'Khadija', userId: 'u-1' })).toEqual({
      kind: 'member',
      id: 'u-1',
      name: 'Khadija',
    });
  });

  it('is nobody when signed out', () => {
    expect(personOf(undefined)).toBeUndefined();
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
