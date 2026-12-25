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

import { choiceOf, countToShow, type FeedChoice, filterCount } from './feed-filter';
import type { useOwnerFeed } from './use-owner-feed';

type Feed = ReturnType<typeof useOwnerFeed>;

const NOTHING_ON: FeedChoice = { trainers: [], unseen: false };

/** "26 updates", or "50+ updates" while our server has older ones that are not loaded yet. */
function countLine(feed: Feed, { t, language }: ReturnType<typeof useTranslation>) {
  const number = countToShow(feed.state, feed.posts.length, feed.hasMore);
  if (number === undefined) return undefined;
  const count = String(number);
  if (feed.hasMore) return t('profile.postCountAtLeast', { count });
  return t(`trainerFilter.updates.${pluralForm(number, language)}`, { count });
}

/** The words on the sheet's button, with the same "+" while older updates are not loaded yet. */
function showLabel(number: number, more: boolean, words: ReturnType<typeof useTranslation>) {
  const { t, language } = words;
  const count = String(number);
  if (!more) return t(`trainerFilter.showUpdates.${pluralForm(number, language)}`, { count });
  return number === 0
    ? t('trainerFilter.showUpdatesAny')
    : t('trainerFilter.showUpdatesAtLeast', { count });
}

/** The owner's search bar, Filter button and "26 updates" line on Updates (approved design C). */
export function UpdatesFilterBar({ feed, edge }: { feed: Feed; edge: number }) {
  const words = useTranslation();
  const { t, language } = words;
  const nameOf = (id: string) => feed.trainers.find((trainer) => trainer.id === id)?.name ?? '';
  const summary = summaryLine([
    countLine(feed, words),
    feed.filter.met ? t('trainerFilter.unseen') : undefined,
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
  const words = useTranslation();
  const { t } = words;
  return (
    <FilterSheet
      visible={feed.picking}
      title={t('trainerFilter.title')}
      applied={choiceOf(feed.filter)}
      cleared={NOTHING_ON}
      showLabel={(choice) => showLabel(feed.countFor(choice), feed.hasMore, words)}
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
