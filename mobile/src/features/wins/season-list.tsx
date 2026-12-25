import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Eyebrow } from '@/components/ui/eyebrow';
import { pluralForm } from '@/features/races/race-text';
import { caretForward } from '@/components/ui/arrow-icons';
import { Icon } from '@/components/ui/icon';
import { LogoAvatar } from '@/components/ui/logo-avatar';
import { radius, size } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import type { PublicWin } from '@/features/public-content/public-views';
import { formatDate } from '@/lib/format-date';

type RowProps = { win: PublicWin; first: boolean; onPress: () => void };

function GradeBadge({ grade }: { grade: NonNullable<PublicWin['grade']> }) {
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

function SeasonRow({ win, first, onPress }: RowProps) {
  const { language } = useTranslation();
  const theme = useTheme();
  const race = win.race;
  const place = `${win.venue} · ${formatDate(win.isoDate, language)}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${win.horse}. ${race}. ${place}`}
      onPress={onPress}
      className="flex-row items-center gap-compact px-md active:opacity-70"
    >
      <View className="py-compact">
        {win.thumb ? (
          <Image
            source={win.thumb}
            alt={win.alt}
            contentFit="cover"
            contentPosition={win.focus ?? 'center'}
            style={{ width: size.thumb, height: size.thumb, borderRadius: radius.lg }}
          />
        ) : (
          <LogoAvatar size={size.thumb} corner={radius.lg} />
        )}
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
        <Icon name={caretForward()} size={14} color={theme.muted} />
      </View>
    </Pressable>
  );
}

type SeasonListProps = {
  year: string;
  wins: readonly PublicWin[];
  onOpen: (key: string) => void;
};

/** One season: a small heading with the number of wins, then the wins as a tidy list. */
export function SeasonList({ year, wins, onOpen }: SeasonListProps) {
  const { t, language } = useTranslation();
  return (
    <View className="gap-sm">
      <View className="flex-row justify-between px-xs">
        <Eyebrow spacing="wider" accessibilityRole="header" className="text-eyebrow text-muted">
          {t('winsPage.season', { year })}
        </Eyebrow>
        <Text className="text-caption text-muted">
          {t(`horses.wins.${pluralForm(wins.length, language)}`, { count: String(wins.length) })}
        </Text>
      </View>
      <View className="overflow-hidden rounded-xl border border-hairline bg-surface">
        {wins.map((win, index) => (
          <SeasonRow key={win.key} win={win} first={index === 0} onPress={() => onOpen(win.key)} />
        ))}
      </View>
    </View>
  );
}
