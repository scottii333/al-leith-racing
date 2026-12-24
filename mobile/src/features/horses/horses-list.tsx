import type { ReactElement } from 'react';
import { type FlatList, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabPageScroll } from '@/components/navigation/tab-bar-shrink';
import { pullDownControl } from '@/components/ui/pull-down';
import { AndroidStatusBarStrip } from '@/components/ui/status-bar-strip';
import { size, spacing } from '@/constants/theme';
import type { PullDown } from '@/hooks/use-pull-refresh';
import { useSafePadding } from '@/hooks/use-safe-padding';
import type { StableHorse } from '@/lib/data/stable-horses';

import { HorseCard } from './horse-card';

const PHONE_CARD = 0.52;
/** Cards that came from our server fade in where the shapes were (decision 0064); still with Reduce Motion. */
const appear = FadeIn.duration(200).reduceMotion(ReduceMotion.System);

/** How tall a horse card is: one card per row, always. */
export function useHorseCardHeight() {
  const { width } = useWindowDimensions();
  return Math.round(width * PHONE_CARD);
}

type HorsesListProps = {
  horses: readonly StableHorse[];
  header: ReactElement;
  /** What stands in the list's place when there are no cards: an empty block, the loading shapes or a problem. */
  empty: ReactElement | null;
  /** True for a list loaded from our server, so its cards fade in. */
  fadeIn?: boolean;
  /** The pull-down; nothing while the list is not loaded. */
  pull?: PullDown;
};

/** The Horses tab's big photo cards, under the header each role gets. */
export function HorsesList(props: HorsesListProps) {
  const { horses, header, empty, fadeIn, pull } = props;
  const insets = useSafeAreaInsets();
  const edges = useSafePadding({ side: spacing.md });
  const cardHeight = useHorseCardHeight();
  const { ref: scrollRef, onScroll } = useTabPageScroll<FlatList<StableHorse>>();

  return (
    <>
      <Animated.FlatList
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        className="bg-background"
        data={horses}
        keyExtractor={(horse) => horse.key}
        contentContainerClassName="gap-compact"
        renderItem={({ item }) => (
          <Animated.View entering={fadeIn ? appear : undefined}>
            <HorseCard horse={item} height={cardHeight} />
          </Animated.View>
        )}
        ListHeaderComponent={header}
        ListEmptyComponent={empty ?? undefined}
        refreshControl={pullDownControl(pull)}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{
          // Lets an empty block fill the free space and sit in its middle.
          flexGrow: 1,
          paddingTop: insets.top + spacing.sm,
          // The tab bar floats over the page on newer iPhones, so leave room for it at the very end.
          paddingBottom: insets.bottom + size.tabBar + spacing.xl,
          paddingLeft: edges.paddingLeft,
          paddingRight: edges.paddingRight,
        }}
      />
      <AndroidStatusBarStrip />
    </>
  );
}
