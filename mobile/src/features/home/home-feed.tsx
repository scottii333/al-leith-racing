import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabPageScroll } from '@/components/navigation/tab-bar-shrink';
import { size, spacing } from '@/constants/theme';
import { HomeHeader } from '@/features/home/home-header';
import { HomeSection } from '@/features/home/home-section';
import { LatestResults, RESULT_COUNT } from '@/features/home/latest-results';
import { LatestWins } from '@/features/home/latest-wins';
import { OurStory } from '@/features/home/our-story';
import { StableNumbers } from '@/features/home/stable-numbers';
import { TeamRow } from '@/features/home/team-row';
import { WinRow } from '@/components/wins/win-row';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';
import { getLatestUaeWins } from '@/lib/data/wins';

/** A sideways tablet: the big result on the left, the next wins as a list on the right. */
function WideTop({ width }: { width: number }) {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  const heroWidth = Math.round(width * 0.6);

  return (
    <View className="flex-row items-start">
      <LatestResults width={heroWidth} />
      <View className="flex-1 pe-edge ps-md">
        <HomeSection
          title={t('home.latestWins')}
          action={{
            label: t('home.seeAll'),
            onPress: () => openScreen('/achievements', { navigate: true }),
          }}
          edgeToEdge
        >
          <View className="gap-md">
            {getLatestUaeWins(4, RESULT_COUNT).map((win) => (
              <WinRow key={win.key} win={win} />
            ))}
          </View>
        </HomeSection>
      </View>
    </View>
  );
}

/** Home, top to bottom: header, latest result, latest wins, the numbers, the team, our story. */
export function HomeFeed() {
  const insets = useSafeAreaInsets();
  const { width, isWide } = useScreenSize();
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
        {isWide ? <WideTop width={width} /> : <LatestResults width={width} />}
        {isWide ? null : <LatestWins />}
        <StableNumbers />
        <TeamRow />
        <OurStory />
      </Animated.ScrollView>
      {/* A strip behind the clock and battery, so the page does not scroll under them. */}
      <View
        pointerEvents="none"
        className="absolute inset-x-0 top-0 bg-background"
        style={{ height: insets.top }}
      />
    </View>
  );
}
