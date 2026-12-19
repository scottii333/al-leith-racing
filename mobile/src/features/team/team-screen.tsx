import { Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabPageScroll } from '@/components/navigation/tab-bar-shrink';
import { size, spacing } from '@/constants/theme';
import { featuredMember, TEAM_COUNTRIES } from '@/features/public-content/select-public';
import { usePublicContent } from '@/features/public-content/use-public-content';
import { TeamFeature } from '@/features/team/team-feature';
import { TeamSection } from '@/features/team/team-section';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';

function TeamHeader() {
  const { t } = useTranslation();
  return (
    <View className="flex-row items-end gap-md">
      <View className="flex-1 gap-xs">
        <Text accessibilityRole="header" className="font-display text-hero text-foreground">
          {t('team.title')}
        </Text>
        <Text className="text-caption text-muted">{t('team.subtitle')}</Text>
      </View>
    </View>
  );
}

function Sections({ onOpen }: { onOpen: (key: string) => void }) {
  return (
    <View className="gap-lg">
      {TEAM_COUNTRIES.map((country) => (
        <TeamSection key={country} country={country} onOpen={onOpen} />
      ))}
    </View>
  );
}

/** Team: the feature card, then each country as a list. A trainer opens a sheet. */
export function TeamScreen() {
  const openScreen = useOpenScreen();
  const insets = useSafeAreaInsets();
  const { paddingLeft, paddingRight } = useSafePadding({ side: spacing.md });
  const { ref: scrollRef, onScroll } = useTabPageScroll();
  const { team, wins } = usePublicContent();
  // The feature card shows the trainer of the stable's newest Group 1 winner.
  const featured = featuredMember(team, wins);
  const open = (key: string) => openScreen({ pathname: '/trainer/[key]', params: { key } });

  return (
    <View className="flex-1 bg-background">
      <Animated.ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentInsetAdjustmentBehavior="never"
        contentContainerClassName="gap-xl"
        contentContainerStyle={{
          paddingTop: insets.top + spacing.md,
          paddingBottom: insets.bottom + size.tabBar + spacing.xl,
          paddingLeft,
          paddingRight,
        }}
      >
        <TeamHeader />
        {featured ? <TeamFeature member={featured} onPress={() => open(featured.key)} /> : null}
        <Sections onOpen={open} />
      </Animated.ScrollView>
      <View
        pointerEvents="none"
        className="absolute inset-x-0 top-0 bg-background"
        style={{ height: insets.top }}
      />
    </View>
  );
}
