import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassChip } from '@/components/ui/glass-chip';
import { SwirlCover } from '@/components/ui/swirl-cover';
import { radius, size } from '@/constants/theme';
import { useOpenWin } from '@/components/wins/open-win';
import { tileCircle } from '@/features/horses/horse-circles';
import { useTranslation } from '@/i18n';
import type { PublicWin } from '@/features/public-content/public-views';
import { formatDate } from '@/lib/format-date';

type WinCardProps = {
  win: PublicWin;
  /** The card's width in the sideways row. */
  width: number;
};

/** A win as a rounded photo with the facts written under it, never on top. */
export function WinCard({ win, width }: WinCardProps) {
  const { t, language } = useTranslation();
  const openWin = useOpenWin();
  const race = win.race;
  const place = `${win.venue} · ${formatDate(win.isoDate, language)}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${win.horse}. ${race}. ${place}`}
      onPress={() => openWin(win.key)}
      className="gap-compact active:opacity-70"
      style={{ width }}
    >
      <View
        className="bg-tint"
        style={{ height: size.winPhoto, borderRadius: radius.card, overflow: 'hidden' }}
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
          <SwirlCover circle={tileCircle(width)} />
        )}
        {win.grade ? (
          <View className="p-compact">
            <GlassChip
              label={t(`report.grades.${win.grade}`)}
              tone={win.grade === 'G1' ? 'gold' : 'glass'}
            />
          </View>
        ) : null}
      </View>
      <View className="gap-xs">
        <Text className="text-label text-foreground" numberOfLines={1}>
          {win.horse}
        </Text>
        <Text className="text-caption text-muted" numberOfLines={1}>
          {race}
        </Text>
        <Text className="text-caption text-muted" numberOfLines={1}>
          {place}
        </Text>
      </View>
    </Pressable>
  );
}
