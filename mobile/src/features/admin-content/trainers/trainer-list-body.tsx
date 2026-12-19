import { Text } from 'react-native';

import { EmptyBlock } from '@/components/ui/empty-block';
import { SettingsGroup } from '@/features/settings/settings-rows';
import { useTranslation } from '@/i18n';
import type { ContentTrainer } from '@/lib/api/admin-content-trainers';
import type { LoadState } from '@/lib/api/load-state';

import { groupByCountry } from './trainer-list';
import { TrainerRow } from './trainer-row';
import { TrainerListShapes } from './trainer-shapes';

type BodyProps = {
  state: LoadState;
  /** What matches the search; every trainer when nothing is typed. */
  shown: readonly ContentTrainer[];
  /** True when the admin typed a search. */
  searching: boolean;
  onOpen: (trainer: ContentTrainer) => void;
};

/** What stands under the search box: the shapes while loading, the groups, or the one sentence for no one. */
export function TrainerListBody({ state, shown, searching, onOpen }: BodyProps) {
  const { t } = useTranslation();
  if (state === 'shimmer') return <TrainerListShapes />;
  if (state !== 'ready') return null;
  if (shown.length === 0) {
    return searching ? (
      <EmptyBlock icon="search" muted text={t('community.empty')} />
    ) : (
      <EmptyBlock icon="user-circle" text={t('adminContent.trainers.empty')} />
    );
  }
  return (
    <>
      {groupByCountry(shown).map(({ country, trainers }) => (
        <SettingsGroup key={country} title={t(`team.countries.${country}`)}>
          {trainers.map((trainer) => (
            <TrainerRow key={trainer.id} trainer={trainer} onPress={() => onOpen(trainer)} />
          ))}
        </SettingsGroup>
      ))}
    </>
  );
}

/** A grey line for a list that shows an older copy because the newest could not be fetched. */
export function SavedNote() {
  const { t } = useTranslation();
  return <Text className="px-xs text-caption text-muted">{t('loadProblem.savedNote')}</Text>;
}
