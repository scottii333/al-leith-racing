import type { ReactElement } from 'react';
import type { FlatList } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabPageScroll } from '@/components/navigation/tab-bar-shrink';
import { pullDownControl } from '@/components/ui/pull-down';
import { size, spacing } from '@/constants/theme';
import type { PullDown } from '@/hooks/use-pull-refresh';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import type { StableHorse } from '@/lib/data/stable-horses';

import { HorseCard } from './horse-card';

const PHONE_CARD = 0.52;
/** Cards that came from our server fade in where the shapes were (decision 0064); still with Reduce Motion. */
const appear = FadeIn.duration(200).reduceMotion(ReduceMotion.System);

/** One card per row on a phone, two on a tablet, and how tall a card is. */
export function useHorseCardLayout() {
  const { width, isTablet } = useScreenSize();
  return {
    columns: isTablet ? 2 : 1,
    cardHeight: isTablet ? size.featureCard + size.thumbLarge : Math.round(width * PHONE_CARD),
  };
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
  const { isTablet } = useScreenSize();
  const edges = useSafePadding({ side: isTablet ? spacing.xl : spacing.md });
  const { columns, cardHeight } = useHorseCardLayout();
  const { ref: scrollRef, onScroll } = useTabPageScroll<FlatList<StableHorse>>();

  return (
    <Animated.FlatList
      ref={scrollRef}
      onScroll={onScroll}
      scrollEventThrottle={16}
      key={columns}
      className="bg-background"
      data={horses}
      numColumns={columns}
      keyExtractor={(horse) => horse.key}
      columnWrapperClassName={columns > 1 ? 'gap-compact' : undefined}
      contentContainerClassName="gap-compact"
      renderItem={({ item }) => (
        // Equal widths side by side on a tablet. On a phone (one column) `flex-1` would squash the
        // card's height to nothing and the cards would pile on top of each other.
        <Animated.View
          entering={fadeIn ? appear : undefined}
          className={columns > 1 ? 'flex-1' : undefined}
        >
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
  );
}
