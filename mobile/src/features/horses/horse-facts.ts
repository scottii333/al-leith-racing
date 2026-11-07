import type { BredIn, StableHorse } from '@/lib/data/stable-horses';
import type { TeamKey } from '@/lib/data/team';

export type HorseFactKey =
  'age' | 'sex' | 'breed' | 'sire' | 'dam' | 'colour' | 'bredIn' | 'trainer';

/** One line of the Overview. No value means the admin has not entered it yet. */
export type HorseFact = { key: HorseFactKey; value?: string };

/** The words for names the screen translates: a trainer's name and a country. */
export type FactNames = { trainer: (key: TeamKey) => string; bredIn: (code: BredIn) => string };

/**
 * The Overview lines. Age, sex, breed, sire and dam always show, so a missing one reads
 * "Not added yet"; colour shows only once it is entered. Bred in and trainer come from the owner's list.
 */
export function horseFacts(horse: StableHorse, names: FactNames): HorseFact[] {
  const { age, sex, breed, sire, dam, colour } = horse.details;
  const facts: HorseFact[] = [
    { key: 'age', value: age === undefined ? undefined : String(age) },
    { key: 'sex', value: sex },
    { key: 'breed', value: breed },
    { key: 'sire', value: sire },
    { key: 'dam', value: dam },
  ];
  if (colour) facts.push({ key: 'colour', value: colour });
  if (horse.bredIn) facts.push({ key: 'bredIn', value: names.bredIn(horse.bredIn) });
  facts.push({ key: 'trainer', value: trainerNames(horse.trainers, names.trainer) });
  return facts;
}

/** "Antonio Cintra, Julio Olascoaga". */
export function trainerNames(keys: readonly TeamKey[], nameOf: (key: TeamKey) => string): string {
  return keys.map(nameOf).join(', ');
}
