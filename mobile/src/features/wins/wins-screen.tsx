import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useOpenWin } from '@/components/wins/open-win';
import { GlassPill } from '@/components/ui/glass-pill';
import { size, spacing } from '@/constants/theme';
import { ReportPanel } from '@/features/wins/report-panel';
import { ResultsGlance } from '@/features/wins/results-glance';
import { SeasonList } from '@/features/wins/season-list';
import { WinFilters } from '@/features/wins/win-filters';
import { WinsFeature } from '@/features/wins/wins-feature';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';
import { getAllWins, getWin, type WinKey } from '@/lib/data/wins';
import { filterWins, groupBySeason, type WinFilter } from '@/lib/data/wins-filter';
import { STABLE_STATS } from '@/lib/data/stable-stats';

const FEATURED: WinKey = 'yechance';

function WinsHeader({ recorded }: { recorded: number }) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <View className="flex-row items-end gap-md">
      <View className="flex-1 gap-xs">
        <Text
          accessibilityRole="header"
          className="font-display text-hero text-foreground tablet:text-hero-lg"
        >
          {t('winsPage.title')}
        </Text>
        <Text className="text-caption text-muted">
          {t('winsPage.subtitle', { total: String(STABLE_STATS.wins), recorded: String(recorded) })}
        </Text>
      </View>
      <GlassPill
        label={t('home.goToSignIn')}
        icon={{ ios: 'person', android: 'person' }}
        onPress={() => router.push('/sign-in')}
      />
    </View>
  );
}

function Seasons({
  filter,
  selected,
  onOpen,
}: {
  filter: WinFilter;
  selected?: WinKey;
  onOpen: (key: WinKey) => void;
}) {
  const { t } = useTranslation();
  const { isTablet, isWide } = useScreenSize();
  const seasons = groupBySeason(filterWins(getAllWins(), filter));
  if (seasons.length === 0)
    return <Text className="text-body text-muted">{t('winsPage.empty')}</Text>;
  const lists = seasons.map((season) => (
    <SeasonList
      key={season.year}
      year={season.year}
      wins={season.wins}
      selected={selected}
      onOpen={onOpen}
    />
  ));
  // A tablet held upright shows the seasons side by side.
  if (isTablet && !isWide && lists.length > 1) {
    return (
      <View className="flex-row items-start gap-lg">
        {lists.map((list) => (
          <View key={list.key} className="flex-1">
            {list}
          </View>
        ))}
      </View>
    );
  }
  return <View className="gap-lg">{lists}</View>;
}

/** Wins: the Group 1 card, the owner's figures, filters, then every recorded win by season. */
export function WinsScreen() {
  const insets = useSafeAreaInsets();
  const openWin = useOpenWin();
  const { isWide } = useScreenSize();
  const { paddingLeft, paddingRight } = useSafePadding({ side: spacing.md });
  const [filter, setFilter] = useState<WinFilter>('all');
  const [selected, setSelected] = useState<WinKey>(FEATURED);
  const all = getAllWins();
  const featured = getWin(FEATURED);
  const chosen = getWin(selected);
  const open = (key: WinKey) => (isWide ? setSelected(key) : openWin(key));

  return (
    <View className="flex-1 flex-row bg-background">
      <ScrollView
        contentInsetAdjustmentBehavior="never"
        contentContainerClassName="gap-xl"
        contentContainerStyle={{
          paddingTop: insets.top + spacing.md,
          paddingBottom: insets.bottom + size.tabBar + spacing.xl,
        }}
      >
        <View style={{ paddingLeft, paddingRight }} className="gap-xl">
          <WinsHeader recorded={all.length} />
          {featured ? <WinsFeature win={featured} onPress={() => open(FEATURED)} /> : null}
          <ResultsGlance />
        </View>
        <View className="gap-lg">
          <WinFilters wins={all} value={filter} onChange={setFilter} edge={paddingLeft} />
          <View style={{ paddingLeft, paddingRight }}>
            <Seasons filter={filter} selected={isWide ? selected : undefined} onOpen={open} />
          </View>
        </View>
      </ScrollView>
      {isWide && chosen ? (
        <ScrollView
          className="border-s border-hairline bg-surface"
          style={{ width: size.sidePanel, flexGrow: 0 }}
          contentContainerStyle={{ padding: spacing.lg, paddingTop: insets.top + spacing.xxl }}
        >
          <ReportPanel win={chosen} />
        </ScrollView>
      ) : null}
      <View
        pointerEvents="none"
        className="absolute inset-x-0 top-0 bg-background"
        style={{ height: insets.top }}
      />
    </View>
  );
}
