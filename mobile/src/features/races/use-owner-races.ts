import { useMemo, useState } from 'react';

import { useTranslation } from '@/i18n';
import { todayIso } from '@/lib/data/race-days';
import { getTeam, type TeamKey } from '@/lib/data/team';
import type { TrainerRace } from '@/lib/data/trainer-races';
import { appliedTrainers } from '@/lib/trainer-choice';

import { filterRaces, type RaceSort, sortRaces } from './race-filter';

/** What the Filter and sort sheet edits: the sort and the trainers (none means every trainer). */
export type RacesChoice = { sort: RaceSort; trainers: readonly TeamKey[] };

export const DEFAULT_RACES: RacesChoice = { sort: 'soonest', trainers: [] };

/** The owner's Races choices: the sort and trainers from the sheet, and the search. */
export function useOwnerRaces(races: readonly TrainerRace[]) {
  const { t, language } = useTranslation();
  const [choice, setChoice] = useState<RacesChoice>(DEFAULT_RACES);
  const [query, setQuery] = useState('');
  const [picking, setPicking] = useState(false);
  const today = todayIso();

  const found = useMemo(() => {
    const trainerName = (key: TeamKey) => t(`team.members.${key}.name`);
    return (trainers: readonly TeamKey[]) =>
      filterRaces(races, { trainers, query }, trainerName, today);
    // `t` follows `language`, which is listed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [races, query, language, today]);

  const shown = useMemo(
    () =>
      sortRaces(
        found(choice.trainers),
        choice.sort,
        getTeam().map((member) => member.key),
      ),
    [found, choice],
  );

  const apply = (next: RacesChoice) => {
    setChoice({ ...next, trainers: appliedTrainers(next.trainers, getTeam().length) });
    setPicking(false);
  };

  return {
    shown,
    /** True when a search or a trainer choice is on, so an empty list means "nothing matches". */
    filtered: query.trim() !== '' || choice.trainers.length > 0,
    choice,
    query,
    setQuery,
    picking,
    setPicking,
    apply,
    /** How many races a choice in the sheet would show, for its "Show N races" button. */
    countFor: (next: RacesChoice) => found(appliedTrainers(next.trainers, getTeam().length)).length,
    /** The number on the Filter button: each trainer ticked, and a sort other than soonest first. */
    onCount: choice.trainers.length + (choice.sort === DEFAULT_RACES.sort ? 0 : 1),
  };
}
