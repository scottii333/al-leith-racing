import type { StableHorse } from '@/lib/data/stable-horses';
import { matchesQuery } from '@/lib/search-match';

/** How the owner's Horses list can be sorted (approved owner preview, screen 4b). */
export type HorseSort = 'az' | 'za' | 'trainer' | 'recent';

export const HORSE_SORTS: readonly HorseSort[] = ['az', 'za', 'trainer', 'recent'];

/** A trainer to tick in the Filter and sort sheet: their account, full name and own photo. */
export type HorseTrainer = { id: string; name: string; photoUrl?: string };

const accountsOf = (horse: StableHorse) => horse.accounts ?? [];

// A plain comparison, as the database orders ids, never the phone's language rules.
function newer(a: StableHorse, b: StableHorse): number {
  const [x, y] = [a.id ?? '', b.id ?? ''];
  if (x === y) return 0;
  return x < y ? 1 : -1;
}

/**
 * The trainers of these horses, A to Z. Trainer accounts are not the public Team page (decision
 * 0063), so the sheet lists the trainers found on the horses.
 */
export function trainersOfHorses(
  horses: readonly StableHorse[],
  language?: string,
): HorseTrainer[] {
  const found = new Map(
    horses.flatMap(accountsOf).map(({ id, name, photoUrl }) => [id, { id, name, photoUrl }]),
  );
  return [...found.values()].sort(
    (a, b) => a.name.localeCompare(b.name, language) || a.id.localeCompare(b.id),
  );
}

/**
 * The horses of the chosen trainer accounts (none chosen means every trainer) that match the
 * search, which looks at the horse's name and its trainers' names.
 */
export function filterHorses(
  horses: readonly StableHorse[],
  trainers: readonly string[],
  query: string,
): StableHorse[] {
  return horses.filter((horse) => {
    const accounts = accountsOf(horse);
    return (
      (trainers.length === 0 || accounts.some((trainer) => trainers.includes(trainer.id))) &&
      matchesQuery([horse.name, ...accounts.map((trainer) => trainer.name)], query)
    );
  });
}

/** Sorts a copy. "Recently added" puts the newest first: our server's ids grow with time. */
export function sortHorses(
  horses: readonly StableHorse[],
  sort: HorseSort,
  language: string,
): StableHorse[] {
  const byName = (a: StableHorse, b: StableHorse) => a.name.localeCompare(b.name, language);
  const firstTrainer = (horse: StableHorse) => accountsOf(horse)[0]?.name ?? '';
  switch (sort) {
    case 'az':
      return [...horses].sort(byName);
    case 'za':
      return [...horses].sort((a, b) => byName(b, a));
    case 'trainer':
      return [...horses].sort(
        (a, b) => firstTrainer(a).localeCompare(firstTrainer(b), language) || byName(a, b),
      );
    case 'recent':
      return [...horses].sort((a, b) => newer(a, b) || byName(a, b));
  }
}
