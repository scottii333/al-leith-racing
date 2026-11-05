import { useRouter } from 'expo-router';

import { HomeSection } from '@/features/home/home-section';
import { NEWS_COUNT } from '@/features/home/news-section';
import { StoryCard } from '@/features/home/story-card';
import { getHighlightWins, getLatestWins } from '@/lib/data/wins';
import { useTranslation } from '@/i18n';

const HOW_MANY = 3;

/** The biggest wins, other than the ones already in the news above. "See all" opens the Achievements tab. */
export function AchievementsSection() {
  const { t } = useTranslation();
  const router = useRouter();
  const inNews = getLatestWins(NEWS_COUNT).map((win) => win.key);

  return (
    <HomeSection
      title={t('tabs.achievements')}
      action={{ label: t('home.wins.seeAll'), onPress: () => router.navigate('/achievements') }}
    >
      {getHighlightWins(HOW_MANY, inNews).map((win) => (
        <StoryCard
          key={win.key}
          photo={win.photo}
          alt={t(`wins.${win.key}.alt`)}
          title={win.horse}
          chips={[t(`wins.${win.key}.category`), t(`wins.${win.key}.venue`)]}
        />
      ))}
    </HomeSection>
  );
}
