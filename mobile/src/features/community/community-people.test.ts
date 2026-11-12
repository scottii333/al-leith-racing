import { getCommunity, getPerson } from '@/lib/data/community';
import type { CommunityPerson } from '@/lib/data/community';

import { filterPeople } from './community-people';

const burke = getPerson('burke');
const watson = getPerson('watson');
if (!burke || !watson) throw new Error('sample people are missing');
const people = [burke, watson];
const textsOf = (person: CommunityPerson) =>
  person.member.key === 'burke' ? ['Karl Burke', 'Trainer'] : ['Doug Watson', 'Trainer'];

describe('the Community', () => {
  it('holds every trainer', () => {
    expect(getCommunity()).toHaveLength(14);
  });

  it('finds a person only by a real key (keys come from links)', () => {
    expect(getPerson('cintra')?.member.key).toBe('cintra');
    expect(getPerson('nobody')).toBeUndefined();
    expect(getPerson(['cintra'])).toBeUndefined();
  });

  it('shows every trainer until something is typed, then only the matches', () => {
    expect(filterPeople(people, '', textsOf)).toEqual(people);
    expect(filterPeople(people, 'watson', textsOf)).toEqual([watson]);
    expect(filterPeople(people, 'nobody', textsOf)).toEqual([]);
  });
});
