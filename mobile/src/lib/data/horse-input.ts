import { type BredIn, nameKey } from '@/lib/data/stable-horses';

/** The countries a trainer can pick, the same codes as the owner's list. */
export const BRED_IN_CHOICES: readonly BredIn[] = ['AE', 'FR', 'GB', 'IRE', 'USA', 'CHI'];
export function isBredIn(value: string): value is BredIn {
  return (BRED_IN_CHOICES as readonly string[]).includes(value);
}

/** Racing's words for a horse's sex. The screen translates them. */
export const SEX_CHOICES = ['colt', 'filly', 'gelding', 'mare', 'horse'] as const;
export type HorseSex = (typeof SEX_CHOICES)[number];

export function isHorseSex(value: string): value is HorseSex {
  return (SEX_CHOICES as readonly string[]).includes(value);
}

/** The breeds a trainer can choose, written as our server takes them (rule R9). The screen shows them as they are. */
export const BREED_CHOICES = ['Thoroughbred', 'Arabian', 'Quarter Horse', 'Other'] as const;
export type HorseBreed = (typeof BREED_CHOICES)[number];

export function isHorseBreed(value: string): value is HorseBreed {
  return (BREED_CHOICES as readonly string[]).includes(value);
}

/** The longest colour, sire and dam our server accepts. */
export const COLOUR_MAX = 40;
export const PARENT_MAX = 80;

/** The longest name racing authorities accept is 18 letters; we allow a little more for the country. */
export const NAME_MAX = 30;
/** The oldest year a racehorse in training could have been born. */
const OLDEST_YEAR_BACK = 25;

/** The oldest and the newest year the year wheel offers, the same range the check allows. */
export function foaledRange(thisYear: number): { minYear: number; maxYear: number } {
  return { minYear: thisYear - OLDEST_YEAR_BACK, maxYear: thisYear };
}

export type HorseInput = {
  name: string;
  bredIn?: BredIn;
  sex?: HorseSex;
  foaled?: string;
  breed?: HorseBreed;
  colour?: string;
  sire?: string;
  dam?: string;
};

/** A horse that passed the checks, as our server takes it (rule R9). A blank box is left out. */
export type CheckedHorse = {
  name: string;
  bredIn?: BredIn;
  sex?: HorseSex;
  foaled?: number;
  breed?: HorseBreed;
  colour?: string;
  sire?: string;
  dam?: string;
};

export type HorseProblem = 'name' | 'duplicate' | 'foaled' | 'wins' | 'colour' | 'sire' | 'dam';

/** A free-text box without its outer and doubled spaces; a blank box is nothing. */
export function tidyText(value: string | undefined): string | undefined {
  const tidy = value?.trim().replace(/\s+/g, ' ') ?? '';
  return tidy === '' ? undefined : tidy;
}

function tooLong(value: string | undefined, max: number, problem: HorseProblem) {
  return value !== undefined && value.length > max ? problem : undefined;
}

/**
 * A horse's registered name: Latin letters (accents allowed), spaces, and the marks horse names
 * use (' . -). Racing registers names in Latin letters, and the link to the horse is made from them.
 */
const NAME_LETTERS = /^[A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF' .-]+$/;

function nameProblem(
  name: string,
  key: string,
  existing: readonly { name: string }[],
  keepName: string | undefined,
): HorseProblem | undefined {
  // A horse with wins keeps the name its wins were published under (decision 0077).
  if (keepName !== undefined && name !== keepName) return 'wins';
  if (name === '' || name.length > NAME_MAX || !NAME_LETTERS.test(name) || key === '')
    return 'name';
  return existing.some((horse) => nameKey(horse.name) === key) ? 'duplicate' : undefined;
}

function foaledProblem(foaled: number | undefined, thisYear: number): HorseProblem | undefined {
  if (foaled === undefined) return undefined;
  const real =
    Number.isInteger(foaled) && foaled <= thisYear && foaled >= thisYear - OLDEST_YEAR_BACK;
  return real ? undefined : 'foaled';
}

/**
 * Checks Add a horse before our server checks again: a name in Latin letters with the marks horse
 * names use, not already among the trainer's horses, a real year foaled if one is given, and a colour,
 * sire and dam within their lengths. A horse that must keep its name (one with wins) passes that name as `keepName`.
 */
export function checkHorse(
  input: HorseInput,
  existing: readonly { name: string }[],
  thisYear: number,
  keepName?: string,
): { ok: true; horse: CheckedHorse } | { ok: false; problems: HorseProblem[] } {
  const name = input.name.trim().replace(/\s+/g, ' ');
  const key = nameKey(name);
  const foaledText = input.foaled?.trim() ?? '';
  const foaled = foaledText === '' ? undefined : Number(foaledText);
  const colour = tidyText(input.colour);
  const sire = tidyText(input.sire);
  const dam = tidyText(input.dam);
  const problems = [
    nameProblem(name, key, existing, keepName),
    foaledProblem(foaled, thisYear),
    tooLong(colour, COLOUR_MAX, 'colour'),
    tooLong(sire, PARENT_MAX, 'sire'),
    tooLong(dam, PARENT_MAX, 'dam'),
  ].filter((problem): problem is HorseProblem => problem !== undefined);
  if (problems.length > 0) return { ok: false, problems };
  return {
    ok: true,
    horse: {
      name,
      bredIn: input.bredIn,
      sex: input.sex,
      foaled,
      breed: input.breed,
      colour,
      sire,
      dam,
    },
  };
}
