import { pluralForm } from '@/features/races/race-text';
import { FilterBar } from '@/features/trainer-filter/filter-bar';
import { OptionRow, SheetSection, TrainerSection } from '@/features/trainer-filter/filter-rows';
import { FilterSheet } from '@/features/trainer-filter/filter-sheet';
import { summaryLine, trainersPart } from '@/features/trainer-filter/filter-summary';
import { useTranslation } from '@/i18n';
import { toggleTrainer } from '@/lib/trainer-choice';

import { HORSE_SORTS } from './horse-filter';
import { DEFAULT_HORSES, type useOwnerHorses } from './use-owner-horses';

type OwnerHorses = ReturnType<typeof useOwnerHorses>;

/** The owner's search bar, Filter and sort button, and the "53 horses · A–Z" line. */
export function HorsesFilterBar({ horses }: { horses: OwnerHorses }) {
  const { t, language } = useTranslation();
  const count = horses.shown.length;
  const summary = summaryLine([
    t(`horses.count.${pluralForm(count, language)}`, { count: String(count) }),
    trainersPart(
      horses.choice.trainers,
      (key) => t(`team.members.${key}.name`),
      (n) => t(`trainerFilter.trainers.${pluralForm(n, language)}`, { count: String(n) }),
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
          <TrainerSection
            mode="many"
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
