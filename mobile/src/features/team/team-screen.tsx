import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabPageScroll } from '@/components/navigation/tab-bar-shrink';
import { size, spacing } from '@/constants/theme';
import { TeamFeature } from '@/features/team/team-feature';
import { TeamSection } from '@/features/team/team-section';
import { TrainerDetails } from '@/features/team/trainer-details';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';
import { getMember, TEAM_COUNTRIES, type TeamKey } from '@/lib/data/team';

// The feature card shows the trainer of the stable's Group 1 winner.
const FEATURED: TeamKey = 'burke';

function TeamHeader() {
  const { t } = useTranslation();
  return (
    <View className="flex-row items-end gap-md">
      <View className="flex-1 gap-xs">
        <Text
          accessibilityRole="header"
          className="font-display text-hero text-foreground tablet:text-hero-lg"
        >
          {t('team.title')}
        </Text>
        <Text className="text-caption text-muted">{t('team.subtitle')}</Text>
      </View>
    </View>
  );
}

function Sections({ selected, onOpen }: { selected?: TeamKey; onOpen: (key: TeamKey) => void }) {
  const { isTablet, isWide } = useScreenSize();
  const sections = TEAM_COUNTRIES.map((country) => (
    <TeamSection key={country} country={country} selected={selected} onOpen={onOpen} />
  ));
  if (!isTablet || isWide) return <View className="gap-lg">{sections}</View>;
  // A tablet held upright: the UAE on the left, France and the UK on the right.
  return (
    <View className="flex-row items-start gap-lg">
      <View className="flex-1 gap-lg">{sections[0]}</View>
      <View className="flex-1 gap-lg">{sections.slice(1)}</View>
    </View>
  );
}

/** Team: the feature card, then each country as a list. A trainer opens a sheet, or the side panel on a sideways tablet. */
export function TeamScreen() {
  const openScreen = useOpenScreen();
  const insets = useSafeAreaInsets();
  const { isWide } = useScreenSize();
  const { paddingLeft, paddingRight } = useSafePadding({ side: spacing.md });
  const { ref: scrollRef, onScroll } = useTabPageScroll();
  const [selected, setSelected] = useState<TeamKey>(FEATURED);
  const featured = getMember(FEATURED);
  const chosen = getMember(selected);
  const open = (key: TeamKey) =>
    isWide ? setSelected(key) : openScreen({ pathname: '/trainer/[key]', params: { key } });

  return (
    <View className="flex-1 flex-row bg-background">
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
        {featured ? <TeamFeature member={featured} onPress={() => open(FEATURED)} /> : null}
        <Sections selected={isWide ? selected : undefined} onOpen={open} />
      </Animated.ScrollView>
      {isWide && chosen ? (
        <ScrollView
          className="border-s border-hairline bg-surface"
          style={{ width: size.sidePanel, flexGrow: 0 }}
          contentContainerStyle={{
            padding: spacing.lg,
            paddingTop: insets.top + spacing.xxl,
            paddingBottom: insets.bottom + size.tabBar + spacing.xl,
          }}
        >
          <TrainerDetails member={chosen} width={size.sidePanel - spacing.lg * 2} />
        </ScrollView>
      ) : null}
      <View
        pointerEvents="none"
        className="absolute inset-x-0 top-0 bg-background"
        style={{ height: insets.top }}
      />
    </View>
  );
}
