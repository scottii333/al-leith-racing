import { type BredIn, horseKey } from '@/lib/data/stable-horses';

/** The countries a trainer can pick, the same codes as the owner's list. */
export const BRED_IN_CHOICES: readonly BredIn[] = ['AE', 'FR', 'GB', 'IRE', 'USA', 'CHI'];
/** Racing's words for a horse's sex. The screen translates them. */
export const SEX_CHOICES = ['colt', 'filly', 'gelding', 'mare', 'horse'] as const;
export type HorseSex = (typeof SEX_CHOICES)[number];

export function isHorseSex(value: string): value is HorseSex {
  return (SEX_CHOICES as readonly string[]).includes(value);
}

/** The longest name racing authorities accept is 18 letters; we allow a little more for the country. */
export const NAME_MAX = 30;
/** The oldest year a racehorse in training could have been born. */
export const OLDEST_YEAR_BACK = 25;

export type HorseInput = {
  name: string;
  bredIn?: BredIn;
  sex?: HorseSex;
  foaled?: string;
};

/** A horse that passed the checks, as our server takes it (rule R9). */
export type CheckedHorse = { name: string; bredIn?: BredIn; sex?: HorseSex; foaled?: number };

export type HorseProblem = 'name' | 'duplicate' | 'foaled' | 'wins';

/**
 * A horse's registered name: Latin letters (accents allowed), spaces, and the marks horse names
 * use (' . -). Racing registers names in Latin letters, and the link to the horse is made from them.
 */
const NAME_LETTERS = /^[A-Za-z\u00C0-\u00FF' .-]+$/;

function nameProblem(
  name: string,
  key: string,
  existing: readonly { key: string }[],
  keepName: string | undefined,
): HorseProblem | undefined {
  // A horse with wins keeps the name its wins were published under (decision 0077).
  if (keepName !== undefined && name !== keepName) return 'wins';
  if (name === '' || name.length > NAME_MAX || !NAME_LETTERS.test(name) || key === '')
    return 'name';
  return existing.some((horse) => horse.key === key) ? 'duplicate' : undefined;
}

function foaledProblem(foaled: number | undefined, thisYear: number): HorseProblem | undefined {
  if (foaled === undefined) return undefined;
  const real =
    Number.isInteger(foaled) && foaled <= thisYear && foaled >= thisYear - OLDEST_YEAR_BACK;
  return real ? undefined : 'foaled';
}

/**
 * Checks Add a horse before our server checks again: a name in Latin letters with the marks horse
 * names use, not already among the trainer's horses, and a real year foaled if one is given. A horse
 * that must keep its name (one with wins) passes that name as `keepName`.
 */
export function checkHorse(
  input: HorseInput,
  existing: readonly { key: string }[],
  thisYear: number,
  keepName?: string,
): { ok: true; horse: CheckedHorse } | { ok: false; problems: HorseProblem[] } {
  const name = input.name.trim().replace(/\s+/g, ' ');
  const key = horseKey(name);
  const foaledText = input.foaled?.trim() ?? '';
  const foaled = foaledText === '' ? undefined : Number(foaledText);
  const problems = [
    nameProblem(name, key, existing, keepName),
    foaledProblem(foaled, thisYear),
  ].filter((problem): problem is HorseProblem => problem !== undefined);
  if (problems.length > 0) return { ok: false, problems };
  return { ok: true, horse: { name, bredIn: input.bredIn, sex: input.sex, foaled } };
}
