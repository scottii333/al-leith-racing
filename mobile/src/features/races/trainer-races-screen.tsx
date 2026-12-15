import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddPill } from '@/components/ui/add-pill';
import { LoadProblem } from '@/components/ui/load-problem';
import { size, spacing } from '@/constants/theme';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useToday } from '@/hooks/use-today';
import { useTranslation } from '@/i18n';
import { type ServerHorse, useOwnHorses } from '@/lib/api/horses';
import { type Loadable, loadState, type LoadState } from '@/lib/api/load-state';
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
  const pick = useHorsesToPick();
  const [adding, setAdding] = useState(false);
  const [pulled, setPulled] = useState(false);

  const refresh = () => {
    setPulled(true);
    void server.reload().finally(() => setPulled(false));
  };

  return (
    <>
      <FlatList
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
          <TrainerRacesHeader onAdd={() => setAdding(true)} stale={view.stale} />
        }
        ListEmptyComponent={
          view.empty ? (
            <Text className="text-body text-muted">{t('trainerRaces.empty')}</Text>
          ) : (
            <NotLoaded state={view.state} onRetry={server.reload} />
          )
        }
        ListFooterComponent={loaded ? <AddRaceButton onPress={() => setAdding(true)} /> : undefined}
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

/** "Your races", its line, the outlined "+ Add race", and the note when the cards are a saved copy. */
function TrainerRacesHeader({ onAdd, stale }: { onAdd: () => void; stale: boolean }) {
  const { t } = useTranslation();
  return (
    <View className="gap-sm pb-sm">
      <View className="flex-row items-center gap-sm">
        <View className="flex-1 gap-xs">
          <Text accessibilityRole="header" className="font-display text-hero text-foreground">
            {t('trainerRaces.title')}
          </Text>
          <Text className="text-caption text-muted">{t('trainerRaces.intro')}</Text>
        </View>
        <AddPill
          title={t('trainerRaces.addShort')}
          onPress={onAdd}
          testID="trainer-races-add-top"
        />
      </View>
      {stale ? (
        <Text className="px-xs text-caption text-muted">{t('loadProblem.savedNote')}</Text>
      ) : null}
    </View>
  );
}

/** The dashed "+ Add a race" under the races. */
function AddRaceButton({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <Pressable
      testID="trainer-races-add"
      accessibilityRole="button"
      onPress={onPress}
      className="mt-sm min-h-control items-center justify-center rounded-card border border-dashed border-muted active:opacity-70"
    >
      <Text className="text-label font-semibold text-primary">+ {t('trainerRaces.add')}</Text>
    </Pressable>
  );
}
