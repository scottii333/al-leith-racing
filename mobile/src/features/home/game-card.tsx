import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassChip } from '@/components/ui/glass-chip';
import { Icon } from '@/components/ui/icon';
import { palette, radius, size, spacing, withAlpha } from '@/constants/theme';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

const PHOTO = require('../../assets/game/game-card.webp') as number;
const scrim = palette.dark['hero-scrim'];
// Lighter at the top than a win's photo: the picture is bright and only the words at the bottom need the dark.
const FADE = `linear-gradient(to bottom, ${withAlpha(scrim, 0.18)} 0%, ${withAlpha(scrim, 0)} 30%, ${withAlpha(scrim, 0.2)} 52%, ${withAlpha(scrim, 0.9)} 100%)`;

/** The way into the horse game, for everyone, under the latest result (decision 0118). */
export function GameCard({ width }: { width: number }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const openScreen = useOpenScreen();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('home.game.title')}. ${t('home.game.play')}`}
      testID="game-card"
      onPress={() => openScreen('/game')}
      className="bg-tint active:opacity-70"
      style={{
        width: width - spacing.md * 2,
        minHeight: size.featureCard,
        marginHorizontal: spacing.md,
        borderRadius: radius.hero,
        overflow: 'hidden',
      }}
    >
      <Image source={PHOTO} contentFit="cover" style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { experimental_backgroundImage: FADE }]} />
      <View className="flex-1 justify-between gap-md p-md">
        <View className="flex-row justify-end">
          <GlassChip label={t('home.game.label')} />
        </View>
        <View className="flex-row items-end justify-between gap-compact">
          <Text className="flex-1 font-display text-title text-hero-text">
            {t('home.game.title')}
          </Text>
          <View className="min-h-control flex-row items-center gap-sm rounded-full bg-hero-button px-edge">
            <Icon name="play" size={spacing.edge} filled color={theme['hero-button-text']} />
            <Text className="text-button text-hero-button-text">{t('home.game.play')}</Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}
