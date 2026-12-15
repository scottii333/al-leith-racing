import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { radius, size } from '@/constants/theme';
import { FADE_AT_BOTTOM } from '@/features/home/photo-fade';
import { useTranslation } from '@/i18n';
import { getLatestWins } from '@/lib/data/wins';

/**
 * A short note over the latest win's photo, so an empty place is never a bare line of text. Its one
 * action, if any, sits under the words.
 */
export function PhotoNote({ text, children }: { text: string; children?: ReactNode }) {
  const { t } = useTranslation();
  const latest = getLatestWins(1)[0];
  return (
    <View
      className="justify-end gap-md overflow-hidden bg-tint p-md"
      style={{ minHeight: size.thumbLarge * 1.75, borderRadius: radius.card }}
    >
      {latest ? (
        <Image
          source={latest.newsPhoto ?? latest.photo}
          alt={t(`wins.${latest.key}.alt`)}
          contentFit="cover"
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { experimental_backgroundImage: FADE_AT_BOTTOM }]}
      />
      <Text className="text-body text-hero-text">{text}</Text>
      {children}
    </View>
  );
}
