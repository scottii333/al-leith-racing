import { ScrollView, View } from 'react-native';

import { size, spacing } from '@/constants/theme';
import { AboutSection } from '@/features/home/about-section';
import { AchievementsSection } from '@/features/home/achievements-section';
import { HomeHeader } from '@/features/home/home-header';
import { NewsSection } from '@/features/home/news-section';
import { useSafePadding } from '@/hooks/use-safe-padding';

/** Home: the header stays at the top, and the latest news, About and Achievements scroll under it. */
export function HomeFeed() {
  // The tab bar floats over the page on newer iPhones, so leave room for it at the very end.
  const { paddingBottom } = useSafePadding({ bottom: size.tabBar + spacing.lg, side: 0 });

  return (
    <View className="flex-1 bg-background">
      <HomeHeader />
      <ScrollView
        contentInsetAdjustmentBehavior="never"
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-xl pt-md"
        contentContainerStyle={{ paddingBottom }}
      >
        <NewsSection />
        <AboutSection />
        <AchievementsSection />
      </ScrollView>
    </View>
  );
}
