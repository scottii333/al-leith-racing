import { FilterBar } from '@/features/trainer-filter/filter-bar';
import { OptionRow, SheetSection, TrainerSection } from '@/features/trainer-filter/filter-rows';
import { FilterSheet } from '@/features/trainer-filter/filter-sheet';
import { summaryLine, trainersPart } from '@/features/trainer-filter/filter-summary';
import { useTranslation } from '@/i18n';
import { toggleTrainer } from '@/lib/trainer-choice';

import { RACE_SORTS } from './race-filter';
import { pluralForm } from './race-text';
import { DEFAULT_RACES, type useOwnerRaces } from './use-owner-races';

type OwnerRaces = ReturnType<typeof useOwnerRaces>;

/** The owner's search bar, Filter and sort button, and the "12 races · Soonest first" line. */
export function RacesFilterBar({ races }: { races: OwnerRaces }) {
  const { t, language } = useTranslation();
  const count = races.shown.length;
  const summary = summaryLine([
    t(`trainerFilter.races.${pluralForm(count, language)}`, { count: String(count) }),
    trainersPart(
      races.choice.trainers,
      (key) => t(`team.members.${key}.name`),
      (n) => t(`trainerFilter.trainers.${pluralForm(n, language)}`, { count: String(n) }),
    ),
    t(`ownerRaces.sorts.${races.choice.sort}`),
  ]);
  return (
    <FilterBar
      placeholder={t('ownerRaces.search')}
      value={races.query}
      onChangeText={races.setQuery}
      filterTitle={t('trainerFilter.sortTitle')}
      count={races.onCount}
      onFilter={() => races.setPicking(true)}
      summary={summary}
    />
  );
}

/** The Filter and sort sheet on Races: the three sorts, then the trainers to tick. */
export function RacesFilterSheet({ races }: { races: OwnerRaces }) {
  const { t, language } = useTranslation();
  return (
    <FilterSheet
      visible={races.picking}
      title={t('trainerFilter.sortTitle')}
      applied={races.choice}
      cleared={DEFAULT_RACES}
      showLabel={(choice) => {
        const count = races.countFor(choice);
        return t(`trainerFilter.showRaces.${pluralForm(count, language)}`, {
          count: String(count),
        });
      }}
      onApply={races.apply}
      onClose={() => races.setPicking(false)}
    >
      {(choice, setChoice) => (
        <>
          <SheetSection title={t('trainerFilter.sort')} one>
            {RACE_SORTS.map((sort) => (
              <OptionRow
                key={sort}
                label={t(`ownerRaces.sorts.${sort}`)}
                on={choice.sort === sort}
                onPress={() => setChoice({ ...choice, sort })}
              />
            ))}
          </SheetSection>
          <TrainerSection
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
