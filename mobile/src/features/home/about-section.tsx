import { HomeSection } from '@/features/home/home-section';
import { StatsBlock } from '@/features/home/stats-block';
import { StoryCard } from '@/features/home/story-card';
import { Text } from 'react-native';
import { useTranslation } from '@/i18n';

/** A short introduction to the stable: the website's photo and headline, one sentence and the numbers. */
export function AboutSection() {
  const { t } = useTranslation();

  return (
    <HomeSection title={t('home.about.eyebrow')}>
      <StoryCard
        photo={require('../../assets/about/trophy-presentation.jpg')}
        alt={t('home.about.imageAlt')}
        title={t('home.about.heading')}
        chips={[]}
        titleLines={3}
      />
      <Text className="text-body text-muted">{t('home.about.tagline')}</Text>
      <StatsBlock />
    </HomeSection>
  );
}
