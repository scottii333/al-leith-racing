import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { arrowForward } from '@/components/ui/arrow-icons';
import { GlassChip } from '@/components/ui/glass-chip';
import { GlassPill } from '@/components/ui/glass-pill';
import { SwirlCover } from '@/components/ui/swirl-cover';
import { radius } from '@/constants/theme';
import { useOpenWin } from '@/components/wins/open-win';
import { FADE_OVER_PHOTO } from '@/features/home/photo-fade';
import { useShareWin } from '@/features/public-content/use-share-win';
import { useTranslation } from '@/i18n';
import type { PublicWin } from '@/features/public-content/public-views';
import { formatDate } from '@/lib/format-date';

type LatestResultCardProps = { win: PublicWin; width: number; height: number };

/** One big result: the photo, a glass label, the headline, the race and date, and the report button. */
export function LatestResultCard({ win, width, height }: LatestResultCardProps) {
  const { t, language } = useTranslation();
  const openWin = useOpenWin();
  const shareWin = useShareWin();
  const headline = t('home.headline', { horse: win.horse, venue: win.venue });
  const label = win.grade
    ? `${t('home.latestResult')} · ${t(`report.grades.${win.grade}`)}`
    : t('home.latestResult');

  return (
    // The whole card opens the report for a finger. For screen readers the card is not one button,
    // so they can reach the headline, Share and "Read the report" one by one.
    <Pressable
      accessible={false}
      onPress={() => openWin(win.key)}
      style={{ width, height, borderRadius: radius.hero, overflow: 'hidden' }}
      className="bg-tint active:opacity-70"
    >
      {win.photo ? (
        <Image
          source={win.photo}
          alt={win.alt}
          contentFit="cover"
          contentPosition={win.focus ?? 'center'}
          transition={200}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <SwirlCover />
      )}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { experimental_backgroundImage: FADE_OVER_PHOTO }]}
      />
      <View className="flex-1 justify-between p-md">
        <View className="flex-row items-start justify-between gap-sm">
          <GlassChip label={label} tone={win.grade === 'G1' ? 'gold' : 'glass'} />
          <GlassPill label={t('home.share')} icon="share" onPhoto onPress={() => shareWin(win)} />
        </View>
        <View className="gap-sm">
          <Text
            accessibilityRole="header"
            className="font-display text-hero text-hero-text"
            numberOfLines={3}
          >
            {headline}
          </Text>
          <Text className="text-caption text-hero-text" numberOfLines={2}>
            {`${win.race} · ${formatDate(win.isoDate, language)}`}
          </Text>
          <View className="flex-row pt-xs">
            <GlassPill
              label={t('home.readReport')}
              title={t('home.readReport')}
              icon={arrowForward()}
              onPhoto
              onPress={() => openWin(win.key)}
            />
          </View>
        </View>
      </View>
    </Pressable>
  );
}
