import {
  checkHorse,
  type HorseInput,
  isHorseBreed,
  isHorseSex,
  tidyText,
} from '@/lib/data/horse-input';
import { horseKey, type StableHorse } from '@/lib/data/stable-horses';

/** The horse the form edits, as Edit horse is opened with it. */
export type HorseEditing = {
  /** Our server's id of the horse. */
  id: string;
  /** The boxes as they stood when the form opened. */
  start: HorseInput;
  /** The photo link the horse has now, when it has one. */
  photoUrl?: string;
  /** True when the horse has wins, which keep its name (decision 0077). */
  hasWins: boolean;
  /** Called with the saved name, so the page can open the horse's new link. */
  onSaved: (name: string) => void;
};

/** The boxes of Edit horse, filled in from the horse. */
export function startOfHorse(horse: StableHorse): HorseInput {
  return {
    name: horse.name,
    bredIn: horse.bredIn,
    sex: horse.details.sex && isHorseSex(horse.details.sex) ? horse.details.sex : undefined,
    foaled: horse.details.foaled === undefined ? '' : String(horse.details.foaled),
    breed:
      horse.details.breed && isHorseBreed(horse.details.breed) ? horse.details.breed : undefined,
    colour: horse.details.colour ?? '',
    sire: horse.details.sire ?? '',
    dam: horse.details.dam ?? '',
  };
}

const tidy = (input: HorseInput) => ({
  name: input.name.trim().replace(/\s+/g, ' '),
  bredIn: input.bredIn,
  sex: input.sex,
  foaled: input.foaled?.trim() ?? '',
  breed: input.breed,
  colour: tidyText(input.colour) ?? '',
  sire: tidyText(input.sire) ?? '',
  dam: tidyText(input.dam) ?? '',
});

/** True when a box differs from the start, so Save stays off until something changes. */
export function horseChanged(form: HorseInput, start: HorseInput): boolean {
  return JSON.stringify(tidy(form)) !== JSON.stringify(tidy(start));
}

/**
 * Checks the boxes of Add or Edit. The horse being edited is no clash with its own name, and a
 * horse with wins keeps its name.
 */
export function checkHorseForm(
  form: HorseInput,
  existing: readonly { key: string }[],
  thisYear: number,
  editing?: HorseEditing,
) {
  const own = editing ? horseKey(editing.start.name) : undefined;
  const others = existing.filter((horse) => horse.key !== own);
  return checkHorse(form, others, thisYear, editing?.hasWins ? editing.start.name : undefined);
}
