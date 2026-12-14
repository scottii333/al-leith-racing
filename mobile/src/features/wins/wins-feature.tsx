import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassChip } from '@/components/ui/glass-chip';
import { palette, radius, size, withAlpha } from '@/constants/theme';
import { useTranslation } from '@/i18n';
import type { Win } from '@/lib/data/wins';
import { formatDate } from '@/lib/format-date';

const scrim = palette.dark['hero-scrim'];
const FADE = `linear-gradient(to bottom, ${withAlpha(scrim, 0)} 35%, ${withAlpha(scrim, 0.85)} 100%)`;

/** The big card at the top of Wins: the stable's latest win in the UAE. */
export function WinsFeature({ win, onPress }: { win: Win; onPress: () => void }) {
  const { t, language } = useTranslation();
  const line = `${t(`wins.${win.key}.race`)} · ${formatDate(win.isoDate, language)}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('winsPage.feature')}. ${win.horse}. ${line}`}
      onPress={onPress}
      className="bg-tint active:opacity-70"
      style={{ height: size.featureCard, borderRadius: radius.hero, overflow: 'hidden' }}
    >
      <Image
        source={win.photo}
        alt={t(`wins.${win.key}.alt`)}
        contentFit="cover"
        contentPosition={win.focus ?? 'center'}
        style={StyleSheet.absoluteFill}
      />
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { experimental_backgroundImage: FADE }]}
      />
      <View className="flex-1 justify-end gap-sm p-edge">
        <GlassChip label={t('winsPage.feature')} tone={win.grade === 'G1' ? 'gold' : 'glass'} />
        <Text className="font-display text-section text-hero-text">{win.horse}</Text>
        <Text className="text-caption text-hero-text">{line}</Text>
      </View>
    </Pressable>
  );
}
