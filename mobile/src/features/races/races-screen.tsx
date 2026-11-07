import { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassPill } from '@/components/ui/glass-pill';
import { size, spacing } from '@/constants/theme';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';
import { getUpcomingRaceDays, todayIso } from '@/lib/data/race-days';
import { monthOf, monthsWith } from '@/lib/month-grid';

import { RaceDayCard } from './race-day-card';
import { RaceDayStrip } from './race-day-strip';
import { SeasonCalendar } from './season-calendar';

/**
 * Members' Races tab: the upcoming UAE race days, the same as the website's calendar.
 * Pick a day to see its races, or open the season calendar. A tablet shows both side by side.
 */
export function RacesScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { isTablet } = useScreenSize();
  const edges = useSafePadding({ side: isTablet ? spacing.xl : spacing.md });
  const sides = { paddingLeft: edges.paddingLeft, paddingRight: edges.paddingRight };
  const days = useMemo(() => getUpcomingRaceDays(todayIso()), []);
  const months = useMemo(() => monthsWith(days.map((day) => day.date)), [days]);
  const [selected, setSelected] = useState(0);
  const [showCalendar, setShowCalendar] = useState(false);
  const [month, setMonth] = useState(months[0] ?? '');
  const day = days[selected];
  // A phone shows the day or the calendar; a tablet has room for both.
  const showDay = isTablet || !showCalendar;
  const showMonth = isTablet || showCalendar;

  const select = (index: number) => {
    setSelected(index);
    const picked = days[index];
    if (picked) setMonth(monthOf(picked.date));
    if (!isTablet) setShowCalendar(false);
  };

  return (
    <ScrollView
      className="bg-background"
      contentInsetAdjustmentBehavior="never"
      contentContainerClassName="gap-md"
      contentContainerStyle={{
        paddingTop: insets.top + spacing.sm,
        // The tab bar floats over the page on newer iPhones, so leave room for it at the very end.
        paddingBottom: insets.bottom + size.tabBar + spacing.xl,
      }}
    >
      <RacesHeader
        sides={sides}
        toggle={
          isTablet || !day ? undefined : { showCalendar, onPress: () => setShowCalendar((v) => !v) }
        }
      />
      {day ? (
        <>
          <RaceDayStrip
            days={days}
            selected={selected}
            onSelect={select}
            edge={sides.paddingLeft}
          />
          <View className="gap-md tablet:flex-row tablet:items-start" style={sides}>
            {showDay ? (
              <View className="tablet:flex-1">
                <RaceDayCard day={day} />
              </View>
            ) : null}
            {showMonth ? (
              <View className="tablet:max-w-form tablet:flex-1">
                <SeasonCalendar
                  days={days}
                  months={months}
                  month={month}
                  onMonth={setMonth}
                  selected={selected}
                  onSelect={select}
                />
              </View>
            ) : null}
          </View>
        </>
      ) : (
        <Text className="text-body text-muted" style={sides}>
          {t('races.empty')}
        </Text>
      )}
    </ScrollView>
  );
}

type RacesHeaderProps = {
  sides: { paddingLeft: number; paddingRight: number };
  /** The button that switches a phone between the day and the season calendar. Left out on a tablet. */
  toggle?: { showCalendar: boolean; onPress: () => void };
};

/** "Upcoming races", the website's one-line explanation, and the calendar button. */
function RacesHeader({ sides, toggle }: RacesHeaderProps) {
  const { t } = useTranslation();
  return (
    <View className="flex-row items-center gap-sm" style={sides}>
      <View className="flex-1 gap-xs">
        <Text accessibilityRole="header" className="font-display text-hero text-foreground">
          {t('races.title')}
        </Text>
        <Text className="text-caption text-muted">{t('races.intro')}</Text>
      </View>
      {toggle ? (
        <GlassPill
          label={toggle.showCalendar ? t('races.showDays') : t('races.showCalendar')}
          icon={
            toggle.showCalendar
              ? { ios: 'list.bullet', android: 'list' }
              : { ios: 'calendar', android: 'calendar_month' }
          }
          onPress={toggle.onPress}
        />
      ) : null}
    </View>
  );
}
