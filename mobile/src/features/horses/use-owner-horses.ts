import { useMemo, useState } from 'react';

import { useTranslation } from '@/i18n';
import type { StableHorse } from '@/lib/data/stable-horses';
import { getTeam, type TeamKey } from '@/lib/data/team';
import { appliedTrainers } from '@/lib/trainer-choice';

import { filterHorses, type HorseSort, sortHorses } from './horse-filter';

/** What the Filter and sort sheet edits: the sort and the trainers (none means every trainer). */
export type HorsesChoice = { sort: HorseSort; trainers: readonly TeamKey[] };

export const DEFAULT_HORSES: HorsesChoice = { sort: 'az', trainers: [] };

/** The owner's Horses choices: the sort and trainers from the sheet, and the search. */
export function useOwnerHorses(horses: readonly StableHorse[]) {
  const { t, language } = useTranslation();
  const [choice, setChoice] = useState<HorsesChoice>(DEFAULT_HORSES);
  const [query, setQuery] = useState('');
  const [picking, setPicking] = useState(false);

  const found = useMemo(() => {
    const trainerName = (key: TeamKey) => t(`team.members.${key}.name`);
    return (trainers: readonly TeamKey[]) => filterHorses(horses, trainers, query, trainerName);
    // `t` follows `language`, which is listed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [horses, query, language]);

  const shown = useMemo(
    () =>
      sortHorses(
        found(choice.trainers),
        choice.sort,
        (key) => t(`team.members.${key}.name`),
        language,
      ),
    // `t` follows `language`, which is listed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [found, choice, language],
  );

  const apply = (next: HorsesChoice) => {
    setChoice({ ...next, trainers: appliedTrainers(next.trainers, getTeam().length) });
    setPicking(false);
  };

  return {
    shown,
    choice,
    query,
    setQuery,
    picking,
    setPicking,
    apply,
    /** How many horses a choice in the sheet would show, for its "Show N horses" button. */
    countFor: (next: HorsesChoice) =>
      found(appliedTrainers(next.trainers, getTeam().length)).length,
    /** The number on the Filter button: each trainer ticked, and a sort other than A to Z. */
    onCount: choice.trainers.length + (choice.sort === DEFAULT_HORSES.sort ? 0 : 1),
  };
}
