import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { palette, withAlpha } from '@/constants/theme';
import { useTranslation } from '@/i18n';
import type { Win } from '@/lib/data/wins';
import { formatDate } from '@/lib/format-date';

const scrim = palette.dark['hero-scrim'];

// Darker from the middle down than other photos, because the heading and form sit low on any photo.
const SIGN_IN_FADE = `linear-gradient(to bottom, ${withAlpha(scrim, 0.55)} 0%, ${withAlpha(scrim, 0.05)} 22%, ${withAlpha(scrim, 0.6)} 45%, ${withAlpha(scrim, 0.92)} 65%, ${withAlpha(scrim, 0.96)} 100%)`;

/** The photo behind Sign in, with the dark fade that keeps white words readable on it. */
export function SignInPhoto({ win }: { win: Win }) {
  const { t, tIfPresent } = useTranslation();
  // The race-day photo (horse with its groom) suits a calm background better than the finish.
  const source = win.newsPhoto ?? win.photo;
  const newsAlt = win.newsPhoto ? tIfPresent(`wins.${win.key}.newsAlt`) : undefined;
  const alt = newsAlt ?? t(`wins.${win.key}.alt`);

  return (
    <View style={StyleSheet.absoluteFill}>
      <Image
        source={source}
        alt={alt}
        contentFit="cover"
        contentPosition={win.newsPhoto ? 'center' : (win.focus ?? 'center')}
        transition={200}
        style={StyleSheet.absoluteFill}
      />
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { experimental_backgroundImage: SIGN_IN_FADE }]}
      />
    </View>
  );
}

/** "Karama Al Leith · Marseille · 5 November 2026": which win the photo shows. */
export function usePhotoCaption(win: Win) {
  const { t, language } = useTranslation();
  return `${win.horse} · ${t(`wins.${win.key}.venue`)} · ${formatDate(win.isoDate, language)}`;
}
