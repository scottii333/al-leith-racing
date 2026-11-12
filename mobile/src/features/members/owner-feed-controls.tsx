import { View } from 'react-native';

import { ChoiceChips } from '@/components/ui/choice-chips';
import { SearchBar } from '@/components/ui/search-bar';
import { useTranslation } from '@/i18n';
import type { TeamKey } from '@/lib/data/team';
import { toggleTrainer, useRecentTrainers } from '@/lib/trainer-choice';

import { EVERY_UPDATE, type FeedFilter, filterCount } from './feed-filter';

type OwnerFeedControlsProps = {
  query: string;
  onQuery: (text: string) => void;
  filter: FeedFilter;
  onFilter: (filter: FeedFilter) => void;
  /** Turns Unseen on: the screen takes note of what this person has watched so far. */
  onUnseen: () => void;
  onOpenFilter: () => void;
  edge: number;
};

const ALL = 'all';
const UNSEEN = 'unseen';

/**
 * The owner's search bar (with the filter button inside) and quick chips: All, Unseen and the
 * trainers chosen most recently, never every trainer (approved owner preview, screen 1).
 */
export function OwnerFeedControls(props: OwnerFeedControlsProps) {
  const { query, onQuery, filter, onFilter, onUnseen, onOpenFilter, edge } = props;
  const { t } = useTranslation();
  const recent = useRecentTrainers();
  const count = filterCount(filter);

  const chips = [
    { key: ALL, label: t('members.feed.all'), selected: count === 0 },
    { key: UNSEEN, label: t('members.feed.unseen'), selected: filter.hidden !== undefined },
    ...recent.map((key) => ({
      key,
      label: t(`team.members.${key}.name`),
      selected: filter.trainers.includes(key),
    })),
  ];

  const press = (key: string) => {
    if (key === ALL) onFilter(EVERY_UPDATE);
    else if (key === UNSEEN) {
      if (filter.hidden) onFilter({ trainers: filter.trainers });
      else onUnseen();
    } else onFilter({ ...filter, trainers: toggleTrainer(filter.trainers, key as TeamKey) });
  };

  return (
    <View className="gap-sm">
      <View style={{ paddingHorizontal: edge }}>
        <SearchBar
          placeholder={t('members.feed.search')}
          value={query}
          onChangeText={onQuery}
          filter={{
            label:
              count > 0
                ? t('trainerFilter.openWithCount', { count: String(count) })
                : t('trainerFilter.open'),
            count,
            onPress: onOpenFilter,
          }}
        />
      </View>
      <ChoiceChips chips={chips} onPress={press} label={t('members.feed.chips')} edge={edge} />
    </View>
  );
}
