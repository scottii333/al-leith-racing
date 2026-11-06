import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassChip } from '@/components/ui/glass-chip';
import { radius, size } from '@/constants/theme';
import { useOpenWin } from '@/components/wins/open-win';
import { useTranslation } from '@/i18n';
import type { Win } from '@/lib/data/wins';
import { formatDate } from '@/lib/format-date';

type WinCardProps = {
  win: Win;
  /** A fixed width in a sideways row; leave out to fill a column. */
  width?: number;
};

/** A win as a rounded photo with the facts written under it, never on top. */
export function WinCard({ win, width }: WinCardProps) {
  const { t, language } = useTranslation();
  const openWin = useOpenWin();
  const race = t(`wins.${win.key}.race`);
  const place = `${t(`wins.${win.key}.venue`)} · ${formatDate(win.isoDate, language)}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${win.horse}. ${race}. ${place}`}
      onPress={() => openWin(win.key)}
      className="gap-compact active:opacity-70"
      style={width ? { width } : { flex: 1 }}
    >
      <View
        className="bg-tint"
        style={{ height: size.winPhoto, borderRadius: radius.card, overflow: 'hidden' }}
      >
        <Image
          source={win.photo}
          alt={t(`wins.${win.key}.alt`)}
          contentFit="cover"
          contentPosition={win.focus ?? 'center'}
          transition={200}
          style={StyleSheet.absoluteFill}
        />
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
