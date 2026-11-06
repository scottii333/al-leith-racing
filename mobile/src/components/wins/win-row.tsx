import { Image } from 'expo-image';
import { Pressable, Text, View } from 'react-native';

import { radius, size } from '@/constants/theme';
import { useOpenWin } from '@/components/wins/open-win';
import { useTranslation } from '@/i18n';
import type { Win } from '@/lib/data/wins';
import { formatDate } from '@/lib/format-date';

/** A win as one line: a small photo, the horse, the race, and where and when. */
export function WinRow({ win }: { win: Win }) {
  const { t, language } = useTranslation();
  const openWin = useOpenWin();
  const race = t(`wins.${win.key}.race`);
  const place = `${t(`wins.${win.key}.venue`)} · ${formatDate(win.isoDate, language)}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${win.horse}. ${race}. ${place}`}
      onPress={() => openWin(win.key)}
      className="flex-row items-center gap-compact active:opacity-70"
    >
      <Image
        source={win.photo}
        alt={t(`wins.${win.key}.alt`)}
        contentFit="cover"
        contentPosition={win.focus ?? 'center'}
        style={{ width: size.thumbLarge, height: size.thumbLarge, borderRadius: radius.lg }}
      />
      <View className="flex-1 gap-xs">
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
