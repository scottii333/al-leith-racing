import { useMemo, useState } from 'react';

import type { PickerChoice } from '@/features/trainer-filter/trainer-picker';
import { useTranslation } from '@/i18n';
import type { StableHorse } from '@/lib/data/stable-horses';
import type { TeamKey } from '@/lib/data/team';

import { filterHorses, type HorseSort, sortHorses } from './horse-filter';

/** The owner's Horses choices: trainers (none means every trainer), the search and the sort. */
export function useOwnerHorses(horses: readonly StableHorse[]) {
  const { t, language } = useTranslation();
  const [trainers, setTrainers] = useState<TeamKey[]>([]);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<HorseSort>('az');
  const [picking, setPicking] = useState(false);

  const shown = useMemo(() => {
    const trainerName = (key: TeamKey) => t(`team.members.${key}.name`);
    return sortHorses(
      filterHorses(horses, trainers, query, trainerName),
      sort,
      trainerName,
      language,
    );
    // `t` follows `language`, which is listed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [horses, trainers, query, sort, language]);

  const apply = (choice: PickerChoice) => {
    setTrainers(choice.trainers);
    setPicking(false);
  };

  return {
    shown,
    trainers,
    setTrainers,
    query,
    setQuery,
    sort,
    setSort,
    picking,
    setPicking,
    apply,
  };
}
