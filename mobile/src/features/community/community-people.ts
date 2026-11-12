import type { CommunityPerson } from '@/lib/data/community';
import { matchesQuery } from '@/lib/search-match';

/** The trainers the search box shows. `textsOf` gives the words a trainer is found by. */
export function filterPeople(
  people: readonly CommunityPerson[],
  query: string,
  textsOf: (person: CommunityPerson) => readonly string[],
): CommunityPerson[] {
  return people.filter((person) => matchesQuery(textsOf(person), query));
}
