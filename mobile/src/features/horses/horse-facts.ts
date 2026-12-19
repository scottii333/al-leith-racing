import type { BredIn, StableHorse } from '@/lib/data/stable-horses';
import type { TeamKey } from '@/lib/data/team';

export type HorseFactKey =
  'age' | 'sex' | 'breed' | 'sire' | 'dam' | 'colour' | 'bredIn' | 'trainer';

/** One line of the Overview. No value means the admin has not entered it yet. */
export type HorseFact = { key: HorseFactKey; value?: string };

/** The words the screen translates (a trainer's name, a country, a sex), and this year for the age. */
export type FactNames = {
  trainer: (key: TeamKey) => string;
  bredIn: (code: BredIn) => string;
  /** "colt" becomes "Colt" (or the Arabic word); other words show as they are. */
  sex?: (value: string) => string;
  /** "Quarter Horse" becomes its word in the language; other words show as they are. */
  breed?: (value: string) => string;
  /** For the age of a horse whose trainer gave the year foaled. */
  year?: number;
};

/**
 * The Overview lines: age and sex always show ("Not added yet" when missing); breed, colour, sire
 * and dam only once entered (rule R9). Bred in and trainer come with the horse: from the owner's list, or from our server for a trainer's own.
 */
export function horseFacts(horse: StableHorse, names: FactNames): HorseFact[] {
  const { sex, breed, sire, dam, colour } = horse.details;
  const age = ageOf(horse, names.year);
  const facts: HorseFact[] = [
    { key: 'age', value: age === undefined ? undefined : String(age) },
    { key: 'sex', value: sex && names.sex ? names.sex(sex) : sex },
  ];
  const optional: HorseFact[] = [
    { key: 'breed', value: breed && names.breed ? names.breed(breed) : breed },
    { key: 'colour', value: colour },
    { key: 'sire', value: sire },
    { key: 'dam', value: dam },
  ];
  facts.push(...optional.filter((fact) => fact.value));
  if (horse.bredIn) facts.push({ key: 'bredIn', value: names.bredIn(horse.bredIn) });
  facts.push({ key: 'trainer', value: trainerNames(horse, names.trainer) });
  return facts;
}

/** The age the admin entered, or (in racing's way) this year minus the year foaled. */
function ageOf(horse: StableHorse, year: number | undefined): number | undefined {
  const { age, foaled } = horse.details;
  if (age !== undefined) return age;
  return foaled !== undefined && year !== undefined ? year - foaled : undefined;
}

/** "Antonio Cintra, Julio Olascoaga": the accounts' names on a horse from our server, else the Team page names. */
export function trainerNames(
  horse: Pick<StableHorse, 'trainers' | 'accounts'>,
  nameOf: (key: TeamKey) => string,
): string {
  const names = horse.accounts?.map((account) => account.name) ?? horse.trainers.map(nameOf);
  return names.join(', ');
}
