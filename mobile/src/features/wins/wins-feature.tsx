import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassChip } from '@/components/ui/glass-chip';
import { SwirlCover } from '@/components/ui/swirl-cover';
import { DISPLAY_MAX_SCALE, palette, radius, size, withAlpha } from '@/constants/theme';
import { useTranslation } from '@/i18n';
import type { PublicWin } from '@/features/public-content/public-views';
import { formatDate } from '@/lib/format-date';

const scrim = palette.dark['hero-scrim'];
const FADE = `linear-gradient(to bottom, ${withAlpha(scrim, 0)} 35%, ${withAlpha(scrim, 0.85)} 100%)`;

/** The big card at the top of Wins: the stable's latest win in the UAE. */
export function WinsFeature({ win, onPress }: { win: PublicWin; onPress: () => void }) {
  const { t, language } = useTranslation();
  const line = `${win.race} · ${formatDate(win.isoDate, language)}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('winsPage.feature')}. ${win.horse}. ${line}`}
      onPress={onPress}
      className="bg-tint active:opacity-70"
      style={{ minHeight: size.featureCard, borderRadius: radius.hero, overflow: 'hidden' }}
    >
      {win.photo ? (
        <Image
          source={win.photo}
          alt={win.alt}
          contentFit="cover"
          contentPosition={win.focus ?? 'center'}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <SwirlCover />
      )}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { experimental_backgroundImage: FADE }]}
      />
      <View className="grow justify-end gap-sm p-edge">
        <GlassChip label={t('winsPage.feature')} tone={win.grade === 'G1' ? 'gold' : 'glass'} />
        <Text
          maxFontSizeMultiplier={DISPLAY_MAX_SCALE}
          className="font-display text-section text-hero-text"
        >
          {win.horse}
        </Text>
        <Text maxFontSizeMultiplier={DISPLAY_MAX_SCALE} className="text-caption text-hero-text">
          {line}
        </Text>
      </View>
    </Pressable>
  );
}
