import { SymbolView } from 'expo-symbols';
import { Pressable, Text, View } from 'react-native';

import { arrowBack, arrowForward } from '@/components/ui/arrow-icons';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import type { RaceDay, VenueKey } from '@/lib/data/race-days';
import { monthGrid } from '@/lib/month-grid';

import { monthTitle, raceDayDate, VENUE_DOT } from './race-text';

const VENUES: readonly VenueKey[] = ['meydan', 'abudhabi', 'alain', 'jebelali', 'sharjah'];
// Any known Monday gives the weekday letters in order (2 November 2026 was a Monday).
const A_MONDAY = Date.UTC(2026, 10, 2);
// Seven equal columns, one per weekday.
const COLUMN = { width: `${100 / 7}%` } as const;

type SeasonCalendarProps = {
  days: readonly RaceDay[];
  /** The months that have race days, "YYYY-MM", in order. */
  months: readonly string[];
  month: string;
  onMonth: (month: string) => void;
  selected: number;
  onSelect: (index: number) => void;
};

/** The month with each race day coloured by its racecourse, as on the website. Tap a day to see its races. */
export function SeasonCalendar({
  days,
  months,
  month,
  onMonth,
  selected,
  onSelect,
}: SeasonCalendarProps) {
  const { t, language } = useTranslation();
  const theme = useTheme();
  const position = months.indexOf(month);

  return (
    <View className="gap-compact rounded-card border border-hairline bg-surface p-compact">
      <View className="flex-row items-center justify-between">
        <MonthButton
          label={t('races.previousMonth')}
          icon={arrowBack()}
          disabled={position <= 0}
          onPress={() => onMonth(months[position - 1] ?? month)}
          color={theme.foreground}
        />
        <Text
          accessibilityLiveRegion="polite"
          className="font-display text-section text-foreground"
        >
          {monthTitle(month, language)}
        </Text>
        <MonthButton
          label={t('races.nextMonth')}
          icon={arrowForward()}
          disabled={position >= months.length - 1}
          onPress={() => onMonth(months[position + 1] ?? month)}
          color={theme.foreground}
        />
      </View>

      <MonthDays month={month} days={days} selected={selected} onSelect={onSelect} />
      <VenueLegend />
    </View>
  );
}

type MonthButtonProps = {
  label: string;
  icon: ReturnType<typeof arrowBack>;
  disabled: boolean;
  onPress: () => void;
  color: string;
};

function MonthButton({ label, icon, disabled, onPress, color }: MonthButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-touch min-w-touch items-center justify-center rounded-full border border-hairline active:opacity-70 ${disabled ? 'opacity-40' : ''}`}
    >
      <SymbolView name={icon} size={16} weight="semibold" tintColor={color} />
    </Pressable>
  );
}

type MonthDaysProps = Pick<SeasonCalendarProps, 'days' | 'month' | 'selected' | 'onSelect'>;

/** The weekday letters, then one square per day; race days are filled with their racecourse's colour. */
function MonthDays({ month, days, selected, onSelect }: MonthDaysProps) {
  const { t, language } = useTranslation();
  const [year, monthNumber] = month.split('-').map(Number);
  const cells = monthGrid(year ?? 2026, monthNumber ?? 1);
  const letters = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(language === 'ar' ? 'ar' : 'en-GB', {
      weekday: 'narrow',
      timeZone: 'UTC',
    }).format(new Date(A_MONDAY + i * 86_400_000)),
  );

  return (
    <View className="flex-row flex-wrap">
      {letters.map((letter, i) => (
        <Text
          key={`l${i}`}
          style={COLUMN}
          className="pb-xs text-center text-caption font-semibold text-muted"
        >
          {letter}
        </Text>
      ))}
      {cells.map((cell, i) => {
        const index = cell.iso ? days.findIndex((day) => day.date === cell.iso) : -1;
        const day = days[index];
        return (
          <View key={`c${i}`} style={COLUMN} className="items-center py-hair">
            {day ? (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: index === selected }}
                accessibilityLabel={`${raceDayDate(day, language, true)}, ${t(`races.venueNames.${day.venue}`)}`}
                onPress={() => onSelect(index)}
                className={`min-h-touch min-w-touch items-center justify-center rounded-full active:opacity-70 ${VENUE_DOT[day.venue]} ${index === selected ? 'border-2 border-foreground' : ''}`}
              >
                <Text className="text-label font-bold text-hero-text">{cell.day}</Text>
              </Pressable>
            ) : (
              <View className="min-h-touch min-w-touch items-center justify-center">
                <Text className="text-label text-muted">{cell.day ?? ''}</Text>
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

/** Which colour is which racecourse, as on the website. */
function VenueLegend() {
  const { t } = useTranslation();
  return (
    <View className="gap-compact">
      {/* A thin line above the legend, drawn as its own strip so only the top edge shows. */}
      <View className="h-hair bg-hairline" />
      <View className="flex-row flex-wrap gap-y-sm">
        {VENUES.map((venue) => (
          <View key={venue} className="w-1/2 flex-row items-center gap-sm">
            <View className={`h-compact w-compact rounded-full ${VENUE_DOT[venue]}`} />
            <Text className="text-caption text-foreground">{t(`races.venueNames.${venue}`)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
