import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { PageDots } from '@/components/ui/page-dots';

import { size, spacing } from '@/constants/theme';
import { LatestResultCard } from '@/features/home/latest-result-card';
import { usePageProgress } from '@/hooks/use-page-progress';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';
import { getLatestUaeWins } from '@/lib/data/wins';

/** How many results the big card swipes through. */
export const RESULT_COUNT = 3;

type LatestResultsProps = {
  /** The width the cards may use, so a sideways tablet can put the list beside them. */
  width: number;
};

/** The latest results as big cards that swipe sideways, with lines that follow the finger. */
export function LatestResults({ width }: LatestResultsProps) {
  const { t } = useTranslation();
  const { isTablet } = useScreenSize();
  const cardWidth = width - spacing.md * 2;
  const height = isTablet ? size.heroCardTablet : size.heroCard;
  const results = getLatestUaeWins(RESULT_COUNT);
  const step = cardWidth + spacing.compact;
  const { progress, index, onScroll } = usePageProgress(step, results.length);

  return (
    // Fixed to its width, so on a sideways tablet the next card does not cover the list beside it.
    <View className="gap-compact overflow-hidden" style={{ width }}>
      <Animated.FlatList
        horizontal
        data={results}
        keyExtractor={(win) => win.key}
        renderItem={({ item }) => <LatestResultCard win={item} width={cardWidth} height={height} />}
        ItemSeparatorComponent={() => <View style={{ width: spacing.compact }} />}
        // Android's default hides cards it thinks are off screen; here it can leave a photo blank.
        removeClippedSubviews={false}
        showsHorizontalScrollIndicator={false}
        snapToInterval={step}
        decelerationRate="fast"
        // A hard swipe moves one card, never skips one.
        disableIntervalMomentum
        contentContainerStyle={{ paddingHorizontal: spacing.md }}
        onScroll={onScroll}
        scrollEventThrottle={16}
      />
      <View
        accessible
        accessibilityLabel={t('home.resultOf', {
          current: String(index + 1),
          total: String(results.length),
        })}
      >
        <PageDots
          count={results.length}
          progress={progress}
          dot={spacing.sm}
          long={spacing.lg}
          gap={spacing.sm}
        />
      </View>
    </View>
  );
}
