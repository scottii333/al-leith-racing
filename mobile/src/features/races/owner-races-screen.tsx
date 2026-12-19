import { type FlatList, Text, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabPageScroll } from '@/components/navigation/tab-bar-shrink';
import { EmptyBlock } from '@/components/ui/empty-block';
import { LoadProblem } from '@/components/ui/load-problem';
import { pullDownControl } from '@/components/ui/pull-down';
import { size, spacing } from '@/constants/theme';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTranslation } from '@/i18n';
import { type UpcomingRace, useUpcomingRaces } from '@/lib/api/races';

import { RaceCardPlaceholders } from './race-card-placeholder';
import { RacesFilterBar, RacesFilterSheet } from './races-filter';
import { TrainerRaceCard } from './trainer-race-card';
import { useOwnerRaces } from './use-owner-races';

const NONE: readonly UpcomingRace[] = [];
/** The content fades in where the shapes were (decision 0064); still with Reduce Motion. */
const appear = FadeIn.duration(200).reduceMotion(ReduceMotion.System);

type Server = ReturnType<typeof useUpcomingRaces>;

/** What stands in for the list before it loads: nothing for 0.3 seconds, then shapes, or the problem. */
function NotLoaded({ server, slow }: { server: Server; slow: boolean }) {
  const { t } = useTranslation();
  if (slow) return <RaceCardPlaceholders />;
  if (server.failed) return <LoadProblem title={t('races.cantLoad')} onRetry={server.reload} />;
  return null;
}

/** Nothing to list: "No upcoming races yet." with the calendar, or "No race matches" with the magnifier. */
function NoRaces({ filtered }: { filtered: boolean }) {
  const { t } = useTranslation();
  return (
    <EmptyBlock
      icon={filtered ? 'search' : 'calendar'}
      text={t(filtered ? 'ownerRaces.noMatch' : 'ownerRaces.empty')}
      muted
    />
  );
}

/**
 * Races for owners and the admin: every trainer's upcoming races from our server, soonest first,
 * read only. The search and the Filter and sort sheet narrow it down (decision 0043).
 */
export function OwnerRacesScreen() {
  const insets = useSafeAreaInsets();
  const { ref: scrollRef, onScroll } = useTabPageScroll<FlatList<UpcomingRace>>();
  const { isTablet } = useScreenSize();
  const edges = useSafePadding({ side: isTablet ? spacing.xl : spacing.md });
  const server = useUpcomingRaces();
  const races = useOwnerRaces(server.races ?? NONE);
  const slow = useSlowWait(server.waiting);
  const loaded = server.races !== undefined && !slow;
  const pull = usePullRefresh(server.reload, false);
  const { t } = useTranslation();

  return (
    <>
      <Animated.FlatList
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        className="bg-background"
        data={loaded ? races.shown : NONE}
        keyExtractor={(race) => race.key}
        renderItem={({ item }) => (
          <Animated.View entering={appear}>
            <TrainerRaceCard race={item} trainer={item.trainerName} />
          </Animated.View>
        )}
        refreshControl={pullDownControl(loaded ? pull : undefined)}
        contentContainerClassName="gap-sm self-center tablet:max-w-form"
        contentInsetAdjustmentBehavior="never"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{
          width: '100%',
          // Lets an empty block fill the free space and sit in its middle.
          flexGrow: 1,
          paddingTop: insets.top + spacing.sm,
          // The tab bar floats over the page on newer iPhones, so leave room for it at the very end.
          paddingBottom: insets.bottom + size.tabBar + spacing.xl,
          paddingLeft: edges.paddingLeft,
          paddingRight: edges.paddingRight,
        }}
        ListHeaderComponent={
          <View className="gap-sm pb-sm">
            <Text
              accessibilityRole="header"
              className="font-display text-hero text-foreground"
              testID="owner-races-title"
            >
              {t('ownerRaces.title')}
            </Text>
            <RacesFilterBar races={races} loaded={loaded} />
            {loaded && server.failed ? (
              <Text className="px-xs text-caption text-muted">{t('loadProblem.savedNote')}</Text>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          loaded ? <NoRaces filtered={races.filtered} /> : <NotLoaded server={server} slow={slow} />
        }
      />
      <RacesFilterSheet races={races} />
    </>
  );
}
