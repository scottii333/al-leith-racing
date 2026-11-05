import { FlatList, useWindowDimensions, View } from 'react-native';

import { spacing } from '@/constants/theme';
import { HomeSection } from '@/features/home/home-section';
import { NewsCard } from '@/features/home/news-card';
import { newsCardWidth } from '@/features/home/news-card-width';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { getLatestWins, type Win } from '@/lib/data/wins';
import { formatDate } from '@/lib/format-date';
import { useTranslation } from '@/i18n';

/** How many reports Home shows. Also used to keep the Achievements section from repeating them. */
export const NEWS_COUNT = 3;

/** The latest race reports, newest first, in a row that swipes sideways. A report is written for each win, like the website. */
export function NewsSection() {
  const { t, language } = useTranslation();
  const { width: screenWidth } = useWindowDimensions();
  const { paddingLeft, paddingRight } = useSafePadding({ side: spacing.lg });
  const cardWidth = newsCardWidth(screenWidth);

  const renderCard = ({ item: win }: { item: Win }) => (
    <NewsCard
      width={cardWidth}
      photo={win.newsPhoto ?? win.photo}
      alt={t(win.key === 'spareo' ? 'wins.spareo.newsAlt' : `wins.${win.key}.alt`)}
      title={t('home.news.headline', { horse: win.horse, venue: t(`wins.${win.key}.venue`) })}
      chips={[t('home.news.category'), formatDate(win.isoDate, language)]}
    />
  );

  return (
    <HomeSection title={t('home.news.heading')} edgeToEdge>
      <FlatList
        horizontal
        data={getLatestWins(NEWS_COUNT)}
        keyExtractor={(win) => win.key}
        renderItem={renderCard}
        ItemSeparatorComponent={() => <View style={{ width: spacing.md }} />}
        showsHorizontalScrollIndicator={false}
        // Each swipe stops with a card's edge at the page margin, so cards never rest half-cut.
        snapToInterval={cardWidth + spacing.md}
        snapToAlignment="start"
        decelerationRate="fast"
        contentContainerStyle={{ paddingLeft, paddingRight }}
      />
    </HomeSection>
  );
}
