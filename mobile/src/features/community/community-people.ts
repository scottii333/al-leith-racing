import type { CommunityPerson, CommunityRole } from '@/lib/data/community';
import { matchesQuery } from '@/lib/search-match';

/** The chips on the Community page: everyone, only trainers, or only members. */
export type CommunityFilter = 'all' | CommunityRole;

/** The people a chip and the search box show. `textsOf` gives the words a person is found by. */
export function filterPeople(
  people: readonly CommunityPerson[],
  filter: CommunityFilter,
  query: string,
  textsOf: (person: CommunityPerson) => readonly string[],
): CommunityPerson[] {
  return people.filter(
    (person) =>
      (filter === 'all' || person.role === filter) && matchesQuery(textsOf(person), query),
  );
}

/** Each chip with how many it holds. "All" is always there; an empty chip is left out. */
export function communityChips(people: readonly CommunityPerson[]) {
  const count = (role: CommunityRole) => people.filter((person) => person.role === role).length;
  const chips: { filter: CommunityFilter; count: number }[] = [
    { filter: 'all', count: people.length },
    { filter: 'trainer', count: count('trainer') },
    { filter: 'member', count: count('member') },
  ];
  return chips.filter((chip) => chip.filter === 'all' || chip.count > 0);
}
