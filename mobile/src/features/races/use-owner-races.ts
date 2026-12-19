import { useMemo, useState } from 'react';

import { useToday } from '@/hooks/use-today';
import { useTranslation } from '@/i18n';
import type { UpcomingRace } from '@/lib/api/races';
import { appliedTrainers, stillListed } from '@/lib/trainer-choice';

import { filterRaces, type RaceSort, sortRaces, trainersIn } from './race-filter';

/** What the Filter and sort sheet edits: the sort and the trainer accounts (none means every trainer). */
export type RacesChoice = { sort: RaceSort; trainers: readonly string[] };

export const DEFAULT_RACES: RacesChoice = { sort: 'soonest', trainers: [] };

/** The owner's Races choices: the sort and trainers from the sheet, and the search. */
export function useOwnerRaces(races: readonly UpcomingRace[]) {
  const { language } = useTranslation();
  const [saved, setChoice] = useState<RacesChoice>(DEFAULT_RACES);
  const [query, setQuery] = useState('');
  const [picking, setPicking] = useState(false);
  const today = useToday();
  const trainers = useMemo(() => trainersIn(races, language), [races, language]);
  // A ticked trainer whose races are gone is dropped, so no hidden filter keeps the list empty.
  const choice = useMemo(
    () => ({ ...saved, trainers: stillListed(saved.trainers, trainers) }),
    [saved, trainers],
  );

  const found = useMemo(
    () => (chosen: readonly string[]) => filterRaces(races, { trainers: chosen, query }, today),
    [races, query, today],
  );
  const shown = useMemo(
    () => sortRaces(found(choice.trainers), choice.sort, language),
    [found, choice, language],
  );
  const keep = (chosen: readonly string[]) => appliedTrainers(chosen, trainers.length);

  const apply = (next: RacesChoice) => {
    setChoice({ ...next, trainers: keep(next.trainers) });
    setPicking(false);
  };

  return {
    shown,
    /** The trainers to tick: those with upcoming races, A to Z. */
    trainers,
    /** True when a search or a trainer choice is on, so an empty list means "nothing matches". */
    filtered: query.trim() !== '' || choice.trainers.length > 0,
    choice,
    query,
    setQuery,
    picking,
    setPicking,
    apply,
    /** How many races a choice in the sheet would show, for its "Show N races" button. */
    countFor: (next: RacesChoice) => found(keep(next.trainers)).length,
    /** The number on the Filter button: each trainer ticked, and a sort other than soonest first. */
    onCount: choice.trainers.length + (choice.sort === DEFAULT_RACES.sort ? 0 : 1),
  };
}
