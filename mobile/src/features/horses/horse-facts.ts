import type { BredIn, StableHorse } from '@/lib/data/stable-horses';
import type { TeamKey } from '@/lib/data/team';

export type HorseFactKey =
  'age' | 'sex' | 'breed' | 'sire' | 'dam' | 'colour' | 'bredIn' | 'trainer';

/** One line of the Overview. No value means it has not been entered yet. */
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
 * The Overview lines, as the canvas draws them: age, sex, breed, colour, sire, dam, bred in and
 * trainer, all always there. A missing value shows "Not added yet" (rule R9).
 */
export function horseFacts(horse: StableHorse, names: FactNames): HorseFact[] {
  const { sex, breed, sire, dam, colour } = horse.details;
  const age = ageOf(horse, names.year);
  return [
    { key: 'age', value: age === undefined ? undefined : String(age) },
    { key: 'sex', value: sex && names.sex ? names.sex(sex) : sex },
    { key: 'breed', value: breed && names.breed ? names.breed(breed) : breed },
    { key: 'colour', value: colour },
    { key: 'sire', value: sire },
    { key: 'dam', value: dam },
    { key: 'bredIn', value: horse.bredIn ? names.bredIn(horse.bredIn) : undefined },
    { key: 'trainer', value: trainerNames(horse, names.trainer) || undefined },
  ];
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
