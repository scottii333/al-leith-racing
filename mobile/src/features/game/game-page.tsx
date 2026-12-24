import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useComposedEventHandler } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabPageScroll } from '@/components/navigation/tab-bar-shrink';
import { FocusedStatusBar } from '@/components/ui/focused-status-bar';
import { GlassChip } from '@/components/ui/glass-chip';
import { Icon } from '@/components/ui/icon';
import { StatusBarStrip } from '@/components/ui/status-bar-strip';
import { DISPLAY_MAX_SCALE, palette, radius, size, spacing, withAlpha } from '@/constants/theme';
import { heroHeight } from '@/features/game/game-page-fit';
import { HowToPlay } from '@/features/game/how-to-play';
import { useBestTime } from '@/features/game/use-best-time';
import { useCoverPassed } from '@/hooks/use-cover-passed';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScheme, useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

const PHOTO = require('../../assets/game/game-hero.webp') as number;
const scrim = palette.dark['hero-scrim'];
// Dark at the top for the white clock and at the bottom for the words; the horse between stays bright.
const FADE = `linear-gradient(to bottom, ${withAlpha(scrim, 0.34)} 0%, ${withAlpha(scrim, 0)} 18%, ${withAlpha(scrim, 0)} 60%, ${withAlpha(scrim, 0.82)} 100%)`;

/** The big picture from the game with the horse's name, the race's facts and this phone's best time. */
function GameHero({ height }: { height: number }) {
  const { t } = useTranslation();
  const best = useBestTime();
  const padding = useSafePadding({ top: spacing.sm, side: spacing.md });
  const facts = [t('game.distance'), t('game.surface'), t('game.runners')].join(' · ');

  return (
    <View
      className="justify-between bg-tint"
      style={{
        ...padding,
        minHeight: height,
        paddingBottom: spacing.edge,
        borderBottomLeftRadius: radius.hero,
        borderBottomRightRadius: radius.hero,
        overflow: 'hidden',
      }}
    >
      <Image
        source={PHOTO}
        alt={t('game.imageAlt')}
        contentFit="cover"
        contentPosition="top"
        style={StyleSheet.absoluteFill}
      />
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { experimental_backgroundImage: FADE }]}
      />
      <View className="flex-row justify-end">
        {best ? <GlassChip label={t('game.best', { time: best })} /> : null}
      </View>
      <View className="gap-xs">
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={DISPLAY_MAX_SCALE}
          className="font-display text-hero text-hero-text"
        >
          {t('game.title')}
        </Text>
        <Text maxFontSizeMultiplier={DISPLAY_MAX_SCALE} className="text-caption text-hero-text">
          {facts}
        </Text>
      </View>
    </View>
  );
}

function PlayButton() {
  const { t } = useTranslation();
  const theme = useTheme();
  const openScreen = useOpenScreen();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('game.play')}
      testID="game-play"
      onPress={() => openScreen('/game')}
      className="min-h-row flex-row items-center justify-center gap-snug rounded-full bg-primary px-lg active:opacity-70"
    >
      <Icon name="play" size={spacing.edge} filled color={theme['on-primary']} />
      <Text className="text-button text-on-primary">{t('game.play')}</Text>
    </Pressable>
  );
}

/** The Game tab: a picture from the race, Play, and how to play (decision 0118). For everyone, without an account. */
export function GamePage() {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const dark = useScheme() === 'dark';
  const { paddingLeft, paddingRight } = useSafePadding({ side: spacing.md });
  const height = heroHeight(window.height);
  const { ref: scrollRef, onScroll: onTabScroll } = useTabPageScroll();
  const { passed, onScroll: onCoverScroll } = useCoverPassed(height, insets.top);
  const onScroll = useComposedEventHandler([onCoverScroll, onTabScroll]);

  return (
    <View className="flex-1 bg-background">
      <Animated.ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingBottom: insets.bottom + size.tabBar + spacing.xl }}
      >
        <GameHero height={height} />
        <View className="gap-edge pt-md" style={{ paddingLeft, paddingRight }}>
          <PlayButton />
          <HowToPlay width={window.width - paddingLeft - paddingRight} />
        </View>
      </Animated.ScrollView>
      <FocusedStatusBar style={dark || !passed ? 'light' : 'dark'} />
      {passed ? <StatusBarStrip /> : null}
    </View>
  );
}
