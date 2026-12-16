import { personKey, personOf, samePerson } from './person';

describe('the signed-in person', () => {
  it('is the account by its id for every role, a trainer included (decision 0063)', () => {
    expect(personOf({ role: 'trainer', fullName: 'Karl Burke', userId: 'u-2' })).toEqual({
      id: 'u-2',
      name: 'Karl Burke',
    });
    expect(personOf({ role: 'owner', fullName: 'Khadija', userId: 'u-1' })).toEqual({
      id: 'u-1',
      name: 'Khadija',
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
