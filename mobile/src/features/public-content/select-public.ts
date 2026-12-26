import type { PublicTrainer, PublicWin } from '@/features/public-content/public-views';
import { LEGACY_TRAINER_SLUGS, LEGACY_WIN_SLUGS } from '@/lib/content/legacy-keys';
import type { ContentCountry, StableFacts } from '@/lib/content/types';

/** The big wins number and the two small tiles of Home; the horse total is "at least", so it has a "+". */
export function stableTiles(facts: StableFacts) {
  return {
    wins: String(facts.winsTotal),
    small: [
      { key: 'horses', value: `${facts.horsesTotal}+` },
      { key: 'stables', value: String(facts.stables) },
    ] as const,
  };
}

/** The order of the Team page's country sections. */
export const TEAM_COUNTRIES: readonly ContentCountry[] = ['uae', 'france', 'uk'];

const has = (table: Readonly<Record<string, string>>, key: string) =>
  Object.prototype.hasOwnProperty.call(table, key) ? table[key] : undefined;

/** The latest wins in the UAE; `skip` leaves out the newest ones, already shown elsewhere. */
export function latestUaeWins(wins: readonly PublicWin[], count: number, skip = 0): PublicWin[] {
  return wins.filter((win) => win.country === 'uae').slice(skip, skip + count);
}

// For a screen that is built on a picture: the admin may add a win before its photo.
export function latestPhotoWin(wins: readonly PublicWin[]): PublicWin | undefined {
  return wins.find((win) => win.newsPhoto ?? win.photo) ?? wins[0];
}

/**
 * One win by the address in a link, or nothing. The address often comes from a link (untrusted),
 * so only one that is really in the list finds a win; an older key is turned into its address.
 */
export function findWin(
  wins: readonly PublicWin[],
  key: string | undefined,
): PublicWin | undefined {
  if (typeof key !== 'string') return undefined;
  const slug = has(LEGACY_WIN_SLUGS, key) ?? key;
  return wins.find((win) => win.key === slug);
}

/** One trainer by the address in a link, or nothing when the trainer is not on the team. */
export function findMember(
  team: readonly PublicTrainer[],
  key: string | undefined,
): PublicTrainer | undefined {
  if (typeof key !== 'string') return undefined;
  const slug = has(LEGACY_TRAINER_SLUGS, key) ?? key;
  return team.find((member) => member.key === slug);
}

/** The trainers of one country, in the order of our server. */
export function membersIn(team: readonly PublicTrainer[], country: ContentCountry) {
  return team.filter((member) => member.country === country);
}

/** The trainer of the newest Group 1 win: a fact, not a ranking. */
export function featuredMember(
  team: readonly PublicTrainer[],
  wins: readonly PublicWin[],
): PublicTrainer | undefined {
  const key = wins.find((win) => win.grade === 'G1')?.trainers[0]?.key;
  return team.find((member) => member.key === key);
}
