import { SymbolView } from 'expo-symbols';
import { type ComponentRef, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ChoiceChips } from '@/components/ui/choice-chips';
import { ChoiceMenu } from '@/components/ui/choice-menu';
import { SearchBar } from '@/components/ui/search-bar';
import { spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import type { TeamKey } from '@/lib/data/team';
import { toggleTrainer, useRecentTrainers } from '@/lib/trainer-choice';

import { HORSE_SORTS, type HorseSort } from './horse-filter';
import type { useOwnerHorses } from './use-owner-horses';

const ALL = 'all';

type OwnerHorsesControlsProps = { horses: ReturnType<typeof useOwnerHorses>; edge: number };

/**
 * The owner's search bar with the filter button, the All and recent-trainer chips, and the sort
 * button with its small menu (approved owner preview, screens 4 and 4b).
 */
export function OwnerHorsesControls({ horses, edge }: OwnerHorsesControlsProps) {
  const { t } = useTranslation();
  const recent = useRecentTrainers();
  const count = horses.trainers.length;
  const chips = [
    { key: ALL, label: t('ownerHorses.all'), selected: count === 0 },
    ...recent.map((key) => ({
      key,
      label: t(`team.members.${key}.name`),
      selected: horses.trainers.includes(key),
    })),
  ];
  const press = (key: string) =>
    horses.setTrainers(key === ALL ? [] : toggleTrainer(horses.trainers, key as TeamKey));

  return (
    <View className="gap-sm">
      <SearchBar
        placeholder={t('ownerHorses.search')}
        value={horses.query}
        onChangeText={horses.setQuery}
        filter={{
          label:
            count > 0
              ? t('trainerFilter.openWithCount', { count: String(count) })
              : t('trainerFilter.open'),
          count,
          onPress: () => horses.setPicking(true),
        }}
      />
      <View className="flex-row items-center gap-sm">
        <View className="flex-1">
          <ChoiceChips chips={chips} onPress={press} label={t('ownerHorses.chips')} edge={0} />
        </View>
        <SortButton sort={horses.sort} onSort={horses.setSort} edge={edge} />
      </View>
    </View>
  );
}

type SortButtonProps = { sort: HorseSort; onSort: (sort: HorseSort) => void; edge: number };

/** "A–Z" with a small arrow; opens the sort menu just under itself. */
function SortButton({ sort, onSort, edge }: SortButtonProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const button = useRef<ComponentRef<typeof Pressable>>(null);
  const [top, setTop] = useState<number | undefined>();
  const open = () =>
    button.current?.measureInWindow((_x, y, _width, height) => setTop(y + height + spacing.xs));

  return (
    <>
      <Pressable
        ref={button}
        accessibilityRole="button"
        accessibilityLabel={t('ownerHorses.sortLabel', { choice: t(`ownerHorses.sorts.${sort}`) })}
        onPress={open}
        className={`min-h-touch flex-row items-center gap-xs rounded-full px-md active:opacity-70 ${top === undefined ? 'bg-tint' : 'bg-primary'}`}
      >
        <Text
          className={`text-label font-semibold ${top === undefined ? 'text-primary' : 'text-on-primary'}`}
        >
          {t(`ownerHorses.short.${sort}`)}
        </Text>
        <SymbolView
          name={{ ios: 'chevron.down', android: 'expand_more' }}
          size={12}
          weight="bold"
          tintColor={top === undefined ? theme.primary : theme['on-primary']}
        />
      </Pressable>
      <ChoiceMenu
        visible={top !== undefined}
        title={t('ownerHorses.sortTitle')}
        closeLabel={t('trainerFilter.close')}
        options={HORSE_SORTS.map((key) => ({
          key,
          label: t(`ownerHorses.sorts.${key}`),
          selected: key === sort,
        }))}
        onChoose={(key) => {
          onSort(key as HorseSort);
          setTop(undefined);
        }}
        onClose={() => setTop(undefined)}
        top={top ?? 0}
        edge={edge}
      />
    </>
  );
}
