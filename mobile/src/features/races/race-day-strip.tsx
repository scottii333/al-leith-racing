import { Pressable, ScrollView, Text, View } from 'react-native';

import { size, spacing } from '@/constants/theme';
import { useTranslation } from '@/i18n';
import { headlineClass, type RaceDay } from '@/lib/data/race-days';

import { raceCount, raceDayDate, VENUE_DOT } from './race-text';

type RaceDayStripProps = {
  days: readonly RaceDay[];
  selected: number;
  onSelect: (index: number) => void;
  /** Space at both ends, so the first card lines up with the page edge. */
  edge: number;
};

/** The race days side by side: racecourse, date, and the day's best class (or how many races). */
export function RaceDayStrip({ days, selected, onSelect, edge }: RaceDayStripProps) {
  const { t, language } = useTranslation();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityLabel={t('races.daysLabel')}
      contentContainerClassName="gap-sm"
      contentContainerStyle={{ paddingHorizontal: edge }}
    >
      {days.map((day, index) => {
        const on = index === selected;
        const best = headlineClass(day);
        const isGroupOne = best === 'G1';
        return (
          <Pressable
            key={`${day.venue}-${day.date}`}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onSelect(index)}
            className={`gap-xs rounded-card px-compact py-sm active:opacity-70 ${on ? 'bg-foreground' : 'border border-hairline bg-surface'}`}
            style={{ width: size.teamCard - spacing.lg }}
          >
            <View className="flex-row items-center gap-xs">
              <View className={`h-sm w-sm rounded-full ${VENUE_DOT[day.venue]}`} />
              <Text
                numberOfLines={1}
                className={`flex-1 text-eyebrow uppercase tracking-wider ${on ? 'text-background' : 'text-muted'}`}
              >
                {t(`races.venues.${day.venue}`)}
              </Text>
            </View>
            <Text
              numberOfLines={1}
              className={`font-display text-body ${on ? 'text-background' : 'text-foreground'}`}
            >
              {raceDayDate(day, language)}
            </Text>
            <View
              className={`self-start rounded-full px-sm py-hair ${isGroupOne ? 'bg-gold' : on ? 'bg-surface' : 'bg-tint'}`}
            >
              <Text
                className={`text-caption font-semibold ${isGroupOne ? 'text-on-gold' : 'text-foreground'}`}
              >
                {best
                  ? t(`races.classes.${best}`, { band: '' })
                  : raceCount(day.races.length, language)}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
