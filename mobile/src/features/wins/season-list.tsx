import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { I18nManager, Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, size } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import type { Win, WinKey } from '@/lib/data/wins';
import { formatDate } from '@/lib/format-date';

type RowProps = { win: Win; first: boolean; selected: boolean; onPress: () => void };

function GradeBadge({ grade }: { grade: NonNullable<Win['grade']> }) {
  const { t } = useTranslation();
  const gold = grade === 'G1';
  return (
    <View className={`self-start rounded-full px-sm py-hair ${gold ? 'bg-gold' : 'bg-primary'}`}>
      <Text className={`text-eyebrow ${gold ? 'text-on-gold' : 'text-on-primary'}`}>
        {t(`report.grades.${grade}`)}
      </Text>
    </View>
  );
}

function SeasonRow({ win, first, selected, onPress }: RowProps) {
  const { t, language } = useTranslation();
  const theme = useTheme();
  const race = t(`wins.${win.key}.race`);
  const place = `${t(`wins.${win.key}.venue`)} · ${formatDate(win.isoDate, language)}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${win.horse}. ${race}. ${place}`}
      accessibilityState={{ selected }}
      onPress={onPress}
      className={`flex-row items-center gap-compact px-md active:opacity-70 ${selected ? 'bg-tint' : ''}`}
    >
      <View className="py-compact">
        <Image
          source={win.photo}
          alt={t(`wins.${win.key}.alt`)}
          contentFit="cover"
          contentPosition={win.focus ?? 'center'}
          style={{ width: size.thumb, height: size.thumb, borderRadius: radius.lg }}
        />
      </View>
      {/* The line between rows starts after the photo, as in iPhone lists. */}
      <View
        className="flex-1 flex-row items-center gap-sm self-stretch py-compact"
        style={{
          borderTopWidth: first ? 0 : StyleSheet.hairlineWidth,
          borderColor: theme.hairline,
        }}
      >
        <View className="flex-1 gap-xs">
          {win.grade ? <GradeBadge grade={win.grade} /> : null}
          <Text className="text-label text-foreground">{win.horse}</Text>
          <Text className="text-caption text-muted" numberOfLines={2}>
            {race}
          </Text>
          <Text className="text-caption text-muted">{place}</Text>
        </View>
        <SymbolView
          name={{
            ios: 'chevron.forward',
            android: I18nManager.isRTL ? 'chevron_left' : 'chevron_right',
          }}
          size={14}
          tintColor={theme.muted}
        />
      </View>
    </Pressable>
  );
}

type SeasonListProps = {
  year: string;
  wins: readonly Win[];
  selected?: WinKey;
  onOpen: (key: WinKey) => void;
};

/** One season: a small heading with the number of wins, then the wins as a tidy list. */
export function SeasonList({ year, wins, selected, onOpen }: SeasonListProps) {
  const { t } = useTranslation();
  return (
    <View className="gap-sm">
      <View className="flex-row justify-between px-xs">
        <Text
          accessibilityRole="header"
          className="text-eyebrow uppercase tracking-wider text-muted"
        >
          {t('winsPage.season', { year })}
        </Text>
        <Text className="text-caption text-muted">
          {t('winsPage.seasonCount', { count: String(wins.length) })}
        </Text>
      </View>
      <View className="overflow-hidden rounded-xl border border-hairline bg-surface">
        {wins.map((win, index) => (
          <SeasonRow
            key={win.key}
            win={win}
            first={index === 0}
            selected={win.key === selected}
            onPress={() => onOpen(win.key)}
          />
        ))}
      </View>
    </View>
  );
}
