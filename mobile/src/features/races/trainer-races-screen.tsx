import { useMemo, useState } from 'react';
import { type FlatList, Text, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabPageScroll } from '@/components/navigation/tab-bar-shrink';
import { AddPill } from '@/components/ui/add-pill';
import { Button } from '@/components/ui/button';
import { LoadProblem } from '@/components/ui/load-problem';
import { size, spacing } from '@/constants/theme';
import { addPlace } from '@/features/members/add-place';
import { PhotoNote } from '@/features/members/photo-note';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useToday } from '@/hooks/use-today';
import { useTranslation } from '@/i18n';
import { type ServerHorse, useOwnHorses } from '@/lib/api/horses';
import { type Loadable, loadState, type LoadState } from '@/lib/api/load-state';
import type { UpcomingRace } from '@/lib/api/races';
import { useOwnRaces } from '@/lib/api/trainer-races';

import { AddRaceSheet } from './add-race-sheet';
import { ownRacesView } from './own-races';
import { RaceCardPlaceholders } from './race-card-placeholder';
import { TrainerRaceCard } from './trainer-race-card';

const NO_HORSES: readonly ServerHorse[] = [];
/** The cards fade in where the shapes were (decision 0064); still with Reduce Motion. */
const appear = FadeIn.duration(200).reduceMotion(ReduceMotion.System);

/** What stands in for the cards before they load: nothing for 0.3 seconds, then shapes, or the problem. */
function NotLoaded({ state, onRetry }: { state: LoadState; onRetry: () => unknown }) {
  const { t } = useTranslation();
  if (state === 'shimmer') return <RaceCardPlaceholders />;
  if (state === 'problem') return <LoadProblem title={t('races.cantLoad')} onRetry={onRetry} />;
  return null;
}

/** The trainer's own horses for Add a race's picker, and where they stand. */
function useHorsesToPick(): { horses: readonly ServerHorse[]; load: Loadable } {
  const own = useOwnHorses();
  const slow = useSlowWait(own.waiting);
  const state = loadState({ loaded: own.horses !== undefined, slow, failed: own.failed });
  return { horses: own.horses ?? NO_HORSES, load: { state, retry: own.reload } };
}

/**
 * A trainer's Races tab: only the races they add for their own horses, from our server, soonest
 * first, and a race leaves after its day. No calendar and no website race days (decision 0032).
 */
export function TrainerRacesScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { ref: scrollRef, onScroll } = useTabPageScroll<FlatList<UpcomingRace>>();
  const { isTablet } = useScreenSize();
  const edges = useSafePadding({ side: isTablet ? spacing.xl : spacing.md });
  const today = useToday();
  const server = useOwnRaces();
  const slow = useSlowWait(server.waiting);
  const { races, failed } = server;
  const view = useMemo(
    () => ownRacesView({ races, slow, failed }, today),
    [races, slow, failed, today],
  );
  const loaded = view.state === 'ready';
  const place = addPlace(view.state, view.empty);
  const pick = useHorsesToPick();
  const [adding, setAdding] = useState(false);
  const [pulled, setPulled] = useState(false);

  const refresh = () => {
    setPulled(true);
    void server.reload().finally(() => setPulled(false));
  };

  return (
    <>
      <Animated.FlatList
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        className="bg-background"
        data={view.races}
        keyExtractor={(race) => race.key}
        renderItem={({ item }) => (
          <Animated.View entering={appear}>
            <TrainerRaceCard race={item} />
          </Animated.View>
        )}
        refreshing={pulled}
        onRefresh={loaded ? refresh : undefined}
        contentContainerClassName="gap-sm self-center tablet:max-w-form"
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{
          width: '100%',
          paddingTop: insets.top + spacing.sm,
          // The tab bar floats over the page on newer iPhones, so leave room for it at the very end.
          paddingBottom: insets.bottom + size.tabBar + spacing.xl,
          paddingLeft: edges.paddingLeft,
          paddingRight: edges.paddingRight,
        }}
        ListHeaderComponent={
          <TrainerRacesHeader
            onAdd={place === 'top' ? () => setAdding(true) : undefined}
            stale={view.stale}
          />
        }
        ListEmptyComponent={
          place === 'note' ? (
            <PhotoNote text={t('trainerRaces.empty')}>
              <Button
                variant="onPhoto"
                title={t('trainerRaces.addShort')}
                onPress={() => setAdding(true)}
                testID="trainer-races-add-empty"
              />
            </PhotoNote>
          ) : (
            <NotLoaded state={view.state} onRetry={server.reload} />
          )
        }
      />
      <AddRaceSheet
        visible={adding}
        horses={pick.horses}
        horseLoad={pick.load}
        onClose={() => setAdding(false)}
      />
    </>
  );
}

/**
 * "Your races", the outlined "+ Add race", and the note when the cards are a saved copy.
 * No pill when the list is empty: the note's button is then the one Add on the screen.
 */
function TrainerRacesHeader({ onAdd, stale }: { onAdd: (() => void) | undefined; stale: boolean }) {
  const { t } = useTranslation();
  return (
    <View className="gap-sm pb-sm">
      <View className="flex-row items-center gap-sm">
        <Text accessibilityRole="header" className="flex-1 font-display text-hero text-foreground">
          {t('trainerRaces.title')}
        </Text>
        {onAdd ? (
          <AddPill
            title={t('trainerRaces.addShort')}
            onPress={onAdd}
            testID="trainer-races-add-top"
          />
        ) : null}
      </View>
      {stale ? (
        <Text className="px-xs text-caption text-muted">{t('loadProblem.savedNote')}</Text>
      ) : null}
    </View>
  );
}
