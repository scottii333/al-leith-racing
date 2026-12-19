import { pluralForm } from '@/features/races/race-text';
import { FilterBar } from '@/features/trainer-filter/filter-bar';
import {
  AccountTrainerSection,
  OptionRow,
  SheetSection,
} from '@/features/trainer-filter/filter-rows';
import { FilterSheet } from '@/features/trainer-filter/filter-sheet';
import { listSummary, trainersPart } from '@/features/trainer-filter/filter-summary';
import { useTranslation } from '@/i18n';
import { toggleTrainer } from '@/lib/trainer-choice';

import { HORSE_SORTS } from './horse-filter';
import { DEFAULT_HORSES, type useOwnerHorses } from './use-owner-horses';

type OwnerHorses = ReturnType<typeof useOwnerHorses>;

type HorsesFilterBarProps = {
  horses: OwnerHorses;
  /** False until the first answer: the line then leaves the count out. */
  loaded: boolean;
  /** True when the load failed with nothing saved: the line then says "No horses". */
  failed?: boolean;
};

/** The owner's search bar, Filter and sort button, and the "53 horses · A–Z" line. */
export function HorsesFilterBar({ horses, loaded, failed = false }: HorsesFilterBarProps) {
  const { t, language } = useTranslation();
  const count = horses.shown.length;
  const nameOf = (id: string) => horses.trainers.find((trainer) => trainer.id === id)?.name ?? '';
  const words = {
    count: t(`horses.count.${pluralForm(count, language)}`, { count: String(count) }),
    zero: t('horses.count.zero', { count: '0' }),
  };
  const summary = listSummary({ loaded, failed, count }, words, [
    trainersPart(horses.choice.trainers, nameOf, (n) =>
      t(`trainerFilter.trainers.${pluralForm(n, language)}`, { count: String(n) }),
    ),
    t(`ownerHorses.short.${horses.choice.sort}`),
  ]);
  return (
    <FilterBar
      placeholder={t('ownerHorses.search')}
      value={horses.query}
      onChangeText={horses.setQuery}
      filterTitle={t('trainerFilter.sortTitle')}
      count={horses.onCount}
      onFilter={() => horses.setPicking(true)}
      summary={summary}
    />
  );
}

/** The Filter and sort sheet on Horses: the four sorts, then the trainers to tick. */
export function HorsesFilterSheet({ horses }: { horses: OwnerHorses }) {
  const { t, language } = useTranslation();
  return (
    <FilterSheet
      visible={horses.picking}
      title={t('trainerFilter.sortTitle')}
      applied={horses.choice}
      cleared={DEFAULT_HORSES}
      showLabel={(choice) => {
        const count = horses.countFor(choice);
        return t(`trainerFilter.showHorses.${pluralForm(count, language)}`, {
          count: String(count),
        });
      }}
      onApply={horses.apply}
      onClose={() => horses.setPicking(false)}
    >
      {(choice, setChoice) => (
        <>
          <SheetSection title={t('trainerFilter.sort')} one>
            {HORSE_SORTS.map((sort) => (
              <OptionRow
                key={sort}
                label={t(`ownerHorses.sorts.${sort}`)}
                on={choice.sort === sort}
                onPress={() => setChoice({ ...choice, sort })}
              />
            ))}
          </SheetSection>
          <AccountTrainerSection
            trainers={horses.trainers}
            chosen={choice.trainers}
            onPick={(key) =>
              setChoice({ ...choice, trainers: toggleTrainer(choice.trainers, key) })
            }
          />
        </>
      )}
    </FilterSheet>
  );
}
