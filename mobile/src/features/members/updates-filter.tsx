import { View } from 'react-native';

import { pluralForm } from '@/features/races/race-text';
import { FilterBar } from '@/features/trainer-filter/filter-bar';
import {
  AccountTrainerSection,
  OptionRow,
  SheetSection,
} from '@/features/trainer-filter/filter-rows';
import { FilterSheet } from '@/features/trainer-filter/filter-sheet';
import { summaryLine, trainersPart } from '@/features/trainer-filter/filter-summary';
import { useTranslation } from '@/i18n';
import { toggleTrainer } from '@/lib/trainer-choice';

import { choiceOf, type FeedChoice, filterCount } from './feed-filter';
import type { useOwnerFeed } from './use-owner-feed';

type Feed = ReturnType<typeof useOwnerFeed>;

const NOTHING_ON: FeedChoice = { trainers: [], unseen: false };

/** The owner's search bar, Filter button and "26 updates" line on Updates (approved design C). */
export function UpdatesFilterBar({ feed, edge }: { feed: Feed; edge: number }) {
  const { t, language } = useTranslation();
  const count = feed.posts.length;
  const nameOf = (id: string) => feed.trainers.find((trainer) => trainer.id === id)?.name ?? '';
  // Before the first answer the line never says "0 updates" by mistake.
  const loaded = feed.state === 'ready';
  const summary = summaryLine([
    loaded
      ? t(`trainerFilter.updates.${pluralForm(count, language)}`, { count: String(count) })
      : undefined,
    feed.filter.hidden ? t('trainerFilter.unseen') : undefined,
    trainersPart(feed.filter.trainers, nameOf, (n) =>
      t(`trainerFilter.trainers.${pluralForm(n, language)}`, { count: String(n) }),
    ),
  ]);
  return (
    <View style={{ paddingHorizontal: edge }}>
      <FilterBar
        placeholder={t('members.feed.search')}
        value={feed.query}
        onChangeText={feed.setQuery}
        filterTitle={t('trainerFilter.title')}
        count={filterCount(feed.filter)}
        onFilter={() => feed.setPicking(true)}
        summary={summary}
      />
    </View>
  );
}

/** The Filter sheet on Updates: Show (All or Unseen), then the trainers to tick. */
export function UpdatesFilterSheet({ feed }: { feed: Feed }) {
  const { t, language } = useTranslation();
  return (
    <FilterSheet
      visible={feed.picking}
      title={t('trainerFilter.title')}
      applied={choiceOf(feed.filter)}
      cleared={NOTHING_ON}
      showLabel={(choice) => {
        const count = feed.countFor(choice);
        return t(`trainerFilter.showUpdates.${pluralForm(count, language)}`, {
          count: String(count),
        });
      }}
      onApply={feed.apply}
      onClose={() => feed.setPicking(false)}
    >
      {(choice, setChoice) => (
        <>
          <SheetSection title={t('trainerFilter.show')} one>
            <OptionRow
              label={t('trainerFilter.all')}
              on={!choice.unseen}
              onPress={() => setChoice({ ...choice, unseen: false })}
            />
            <OptionRow
              label={t('trainerFilter.unseen')}
              on={choice.unseen}
              onPress={() => setChoice({ ...choice, unseen: true })}
            />
          </SheetSection>
          <AccountTrainerSection
            trainers={feed.trainers}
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
