import { useState } from 'react';
import { FlatList, View } from 'react-native';

import { size, spacing } from '@/constants/theme';
import { LatestResultCard } from '@/features/home/latest-result-card';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';
import { getLatestWins } from '@/lib/data/wins';

/** How many results the big card swipes through. */
export const RESULT_COUNT = 3;

type LatestResultsProps = {
  /** The width the cards may use, so a sideways tablet can put the list beside them. */
  width: number;
};

/** The latest results as big cards that swipe sideways, with dots that show which one is open. */
export function LatestResults({ width }: LatestResultsProps) {
  const { t } = useTranslation();
  const { isTablet } = useScreenSize();
  const [index, setIndex] = useState(0);
  const cardWidth = width - spacing.md * 2;
  const height = isTablet ? size.heroCardTablet : size.heroCard;
  const results = getLatestWins(RESULT_COUNT);

  return (
    // Fixed to its width, so on a sideways tablet the next card does not cover the list beside it.
    <View className="gap-compact overflow-hidden" style={{ width }}>
      <FlatList
        horizontal
        data={results}
        keyExtractor={(win) => win.key}
        renderItem={({ item }) => <LatestResultCard win={item} width={cardWidth} height={height} />}
        ItemSeparatorComponent={() => <View style={{ width: spacing.compact }} />}
        showsHorizontalScrollIndicator={false}
        snapToInterval={cardWidth + spacing.compact}
        decelerationRate="fast"
        contentContainerStyle={{ paddingHorizontal: spacing.md }}
        onMomentumScrollEnd={(event) =>
          setIndex(Math.round(event.nativeEvent.contentOffset.x / (cardWidth + spacing.compact)))
        }
      />
      <View
        accessible
        accessibilityLabel={t('home.resultOf', {
          current: String(index + 1),
          total: String(results.length),
        })}
        className="flex-row justify-center gap-sm"
      >
        {results.map((win, dot) => (
          <View
            key={win.key}
            className={`h-sm rounded-full ${dot === index ? 'w-lg bg-primary' : 'w-sm bg-hairline'}`}
          />
        ))}
      </View>
    </View>
  );
}
