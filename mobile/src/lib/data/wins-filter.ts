import type { Win, WinCountry } from '@/lib/data/wins';

/** What the chips on Wins can show: every win, only Group races, or one country. */
export type WinFilter = 'all' | 'group' | WinCountry;

// The order of the country chips: the most wins first, then the rest.
const COUNTRY_ORDER: readonly WinCountry[] = ['uae', 'uk', 'france', 'morocco'];

/** The wins that match a chip. */
export function filterWins(wins: readonly Win[], filter: WinFilter): Win[] {
  if (filter === 'all') return [...wins];
  if (filter === 'group') return wins.filter((win) => win.grade !== undefined);
  return wins.filter((win) => win.country === filter);
}

/** Every chip with its count. A country with no wins gets no chip. */
export function filterChips(wins: readonly Win[]): { filter: WinFilter; count: number }[] {
  const chips: { filter: WinFilter; count: number }[] = [
    { filter: 'all', count: wins.length },
    { filter: 'group', count: filterWins(wins, 'group').length },
    ...COUNTRY_ORDER.map((country) => ({
      filter: country,
      count: filterWins(wins, country).length,
    })),
  ];
  return chips.filter((chip) => chip.count > 0);
}

/** Wins split by year, newest year first, keeping the order they came in within a year. */
export function groupBySeason(wins: readonly Win[]): { year: string; wins: Win[] }[] {
  const seasons = new Map<string, Win[]>();
  for (const win of wins) {
    const year = win.isoDate.slice(0, 4);
    seasons.set(year, [...(seasons.get(year) ?? []), win]);
  }
  return [...seasons.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([year, list]) => ({ year, wins: list }));
}
