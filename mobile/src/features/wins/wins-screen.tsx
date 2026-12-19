import { useState } from 'react';
import { Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useOpenWin } from '@/components/wins/open-win';
import { useTabPageScroll } from '@/components/navigation/tab-bar-shrink';
import { size, spacing } from '@/constants/theme';
import { latestUaeWins } from '@/features/public-content/select-public';
import { usePublicContent } from '@/features/public-content/use-public-content';
import type { PublicWin } from '@/features/public-content/public-views';
import { ResultsGlance } from '@/features/wins/results-glance';
import { SeasonList } from '@/features/wins/season-list';
import { WinFilters } from '@/features/wins/win-filters';
import { WinsFeature } from '@/features/wins/wins-feature';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';
import { filterWins, groupBySeason, type WinFilter } from '@/lib/data/wins-filter';

function WinsHeader({ total, recorded }: { total: number; recorded: number }) {
  const { t } = useTranslation();
  return (
    <View className="flex-row items-end gap-md">
      <View className="flex-1 gap-xs">
        <Text accessibilityRole="header" className="font-display text-hero text-foreground">
          {t('winsPage.title')}
        </Text>
        <Text className="text-caption text-muted">
          {t('winsPage.subtitle', { total: String(total), recorded: String(recorded) })}
        </Text>
      </View>
    </View>
  );
}

type SeasonsProps = {
  wins: readonly PublicWin[];
  filter: WinFilter;
  onOpen: (key: string) => void;
};

function Seasons({ wins, filter, onOpen }: SeasonsProps) {
  const { t } = useTranslation();
  const seasons = groupBySeason(filterWins(wins, filter));
  if (seasons.length === 0)
    return <Text className="text-body text-muted">{t('winsPage.empty')}</Text>;
  return (
    <View className="gap-lg">
      {seasons.map((season) => (
        <SeasonList key={season.year} year={season.year} wins={season.wins} onOpen={onOpen} />
      ))}
    </View>
  );
}

/** Wins: the latest UAE win, results at a glance, filters, then every recorded win by season. */
export function WinsScreen() {
  const insets = useSafeAreaInsets();
  const openWin = useOpenWin();
  const { paddingLeft, paddingRight } = useSafePadding({ side: spacing.md });
  const { ref: scrollRef, onScroll } = useTabPageScroll();
  const [filter, setFilter] = useState<WinFilter>('all');
  const { wins: all, facts } = usePublicContent();
  const featured = latestUaeWins(all, 1)[0] ?? all[0];

  return (
    <View className="flex-1 bg-background">
      <Animated.ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentInsetAdjustmentBehavior="never"
        contentContainerClassName="gap-xl"
        contentContainerStyle={{
          paddingTop: insets.top + spacing.md,
          paddingBottom: insets.bottom + size.tabBar + spacing.xl,
        }}
      >
        <View style={{ paddingLeft, paddingRight }} className="gap-xl">
          <WinsHeader total={facts.winsTotal} recorded={all.length} />
          {featured ? <WinsFeature win={featured} onPress={() => openWin(featured.key)} /> : null}
          <ResultsGlance />
        </View>
        <View className="gap-lg">
          <WinFilters wins={all} value={filter} onChange={setFilter} edge={paddingLeft} />
          <View style={{ paddingLeft, paddingRight }}>
            <Seasons wins={all} filter={filter} onOpen={openWin} />
          </View>
        </View>
      </Animated.ScrollView>
      <View
        pointerEvents="none"
        className="absolute inset-x-0 top-0 bg-background"
        style={{ height: insets.top }}
      />
    </View>
  );
}
