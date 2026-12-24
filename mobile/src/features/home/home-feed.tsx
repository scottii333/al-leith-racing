import { useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabPageScroll } from '@/components/navigation/tab-bar-shrink';
import { StatusBarStrip } from '@/components/ui/status-bar-strip';
import { size, spacing } from '@/constants/theme';
import { GameCard } from '@/features/home/game-card';
import { HomeHeader } from '@/features/home/home-header';
import { LatestResults } from '@/features/home/latest-results';
import { LatestWins } from '@/features/home/latest-wins';
import { OurStory } from '@/features/home/our-story';
import { StableNumbers } from '@/features/home/stable-numbers';
import { TeamRow } from '@/features/home/team-row';

/** Home, top to bottom: header, latest result, the game, latest wins, the numbers, the team, our story. */
export function HomeFeed() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { ref: scrollRef, onScroll } = useTabPageScroll();
  // The menu floats over the page, so leave room for it at the very end.
  const paddingBottom = insets.bottom + size.tabBar + spacing.xl;

  return (
    <View className="flex-1 bg-background">
      <Animated.ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentInsetAdjustmentBehavior="never"
        contentContainerClassName="gap-xl"
        contentContainerStyle={{ paddingTop: insets.top + spacing.md, paddingBottom }}
      >
        <HomeHeader />
        <LatestResults width={width} />
        <GameCard width={width} />
        <LatestWins />
        <StableNumbers />
        <TeamRow />
        <OurStory />
      </Animated.ScrollView>
      <StatusBarStrip />
    </View>
  );
}
