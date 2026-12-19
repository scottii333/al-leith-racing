import { useMemo, useState } from 'react';

import { useTranslation } from '@/i18n';
import type { StableHorse } from '@/lib/data/stable-horses';
import { appliedTrainers, stillListed } from '@/lib/trainer-choice';

import { filterHorses, type HorseSort, sortHorses, trainersOfHorses } from './horse-filter';

/** What the Filter and sort sheet edits: the sort and the trainer accounts (none means every trainer). */
export type HorsesChoice = { sort: HorseSort; trainers: readonly string[] };

export const DEFAULT_HORSES: HorsesChoice = { sort: 'az', trainers: [] };

/** The owner's Horses choices: the sort and trainers from the sheet, and the search. */
export function useOwnerHorses(horses: readonly StableHorse[]) {
  const { language } = useTranslation();
  const [saved, setChoice] = useState<HorsesChoice>(DEFAULT_HORSES);
  const [query, setQuery] = useState('');
  const [picking, setPicking] = useState(false);
  const trainers = useMemo(() => trainersOfHorses(horses, language), [horses, language]);
  // A ticked trainer whose horses are gone is dropped, so no hidden filter keeps the list empty.
  const choice = useMemo(
    () => ({ ...saved, trainers: stillListed(saved.trainers, trainers) }),
    [saved, trainers],
  );

  const found = useMemo(
    () => (chosen: readonly string[]) => filterHorses(horses, chosen, query),
    [horses, query],
  );
  const shown = useMemo(
    () => sortHorses(found(choice.trainers), choice.sort, language),
    [found, choice, language],
  );
  const keep = (chosen: readonly string[]) => appliedTrainers(chosen, trainers.length);

  const apply = (next: HorsesChoice) => {
    setChoice({ ...next, trainers: keep(next.trainers) });
    setPicking(false);
  };

  return {
    shown,
    /** The trainers to tick: those of the horses, A to Z. */
    trainers,
    /** True when a search or a trainer choice is on, so an empty list means "nothing matches". */
    filtered: query.trim() !== '' || choice.trainers.length > 0,
    choice,
    query,
    setQuery,
    picking,
    setPicking,
    apply,
    /** How many horses a choice in the sheet would show, for its "Show N horses" button. */
    countFor: (next: HorsesChoice) => found(keep(next.trainers)).length,
    /** The number on the Filter button: each trainer ticked, and a sort other than A to Z. */
    onCount: choice.trainers.length + (choice.sort === DEFAULT_HORSES.sort ? 0 : 1),
  };
}
