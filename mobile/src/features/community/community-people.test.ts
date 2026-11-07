import { getCommunity, getPerson, SAMPLE_SIGNED_IN } from '@/lib/data/community';
import type { CommunityPerson } from '@/lib/data/community';

import { communityChips, filterPeople } from './community-people';

const burke = getPerson('burke');
const watson = getPerson('watson');
if (!burke || !watson) throw new Error('sample people are missing');
const member: CommunityPerson = { ...watson, role: 'member' };
const people = [burke, member];
const textsOf = (person: CommunityPerson) =>
  person.member.key === 'burke' ? ['Karl Burke', 'Trainer'] : ['Doug Watson', 'Member'];

describe('the Community', () => {
  it('holds every sample user, and starts signed in as Karl Burke', () => {
    expect(getCommunity()).toHaveLength(14);
    expect(SAMPLE_SIGNED_IN).toBe('burke');
  });

  it('finds a person only by a real key (keys come from links)', () => {
    expect(getPerson('cintra')?.member.key).toBe('cintra');
    expect(getPerson('nobody')).toBeUndefined();
    expect(getPerson(['cintra'])).toBeUndefined();
  });

  it('filters by chip and by what was typed', () => {
    expect(filterPeople(people, 'all', '', textsOf)).toHaveLength(2);
    expect(filterPeople(people, 'trainer', '', textsOf)).toEqual([burke]);
    expect(filterPeople(people, 'member', '', textsOf)).toEqual([member]);
    expect(filterPeople(people, 'all', 'watson', textsOf)).toEqual([member]);
    expect(filterPeople(people, 'trainer', 'watson', textsOf)).toEqual([]);
  });

  it('leaves out an empty chip but always keeps All', () => {
    expect(communityChips([burke])).toEqual([
      { filter: 'all', count: 1 },
      { filter: 'trainer', count: 1 },
    ]);
    expect(communityChips(people).map((chip) => chip.filter)).toEqual(['all', 'trainer', 'member']);
    expect(communityChips([])).toEqual([{ filter: 'all', count: 0 }]);
  });
});
