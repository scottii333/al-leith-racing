import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { pullDownControl, PullDownNote } from '@/components/ui/pull-down';
import { AndroidStatusBarStrip } from '@/components/ui/status-bar-strip';
import { size, spacing, withAlpha } from '@/constants/theme';
import type { PullDown } from '@/hooks/use-pull-refresh';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTheme } from '@/hooks/use-theme';
import { useToday } from '@/hooks/use-today';
import { useTranslation } from '@/i18n';
import type { UpcomingRace } from '@/lib/api/races';
import { formatNumber } from '@/lib/format-number';

import { RaceBack } from './race-back';
import { horsePageHref, trainerProfileHref } from './race-links';
import { PageRow, ROW_TEXT_START } from './race-page-row';
import { raceDayDate } from './race-text';
import { daysUntil, raceCountdown } from './race-when';

type RacePageProps = {
  race: UpcomingRace;
  /** Owners and the admin see every trainer's races, so the trainer is named; a trainer sees their own. */
  showTrainer: boolean;
  /** Pulling the page down asks our server again. */
  pull?: PullDown;
};

/** One race (decision 0073): the race as a navy ticket, then rows that open its horse and trainer. */
export function RacePage({ race, showTrainer, pull }: RacePageProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { paddingLeft, paddingRight } = useSafePadding({ side: spacing.md });

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        refreshControl={pullDownControl(pull)}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{
          paddingTop: insets.top + spacing.sm + size.touch + spacing.md,
          paddingBottom: insets.bottom + size.tabBar + spacing.xl,
          paddingLeft,
          paddingRight,
        }}
      >
        <View className="w-full gap-lg self-center">
          <PullDownNote pull={pull} />
          <RaceTicket race={race} />
          <View className="overflow-hidden rounded-bar border border-hairline bg-surface">
            <PageRow
              icon="horse"
              caption={t('race.horse')}
              value={race.horse}
              label={t('race.horseLabel', { horse: race.horse })}
              href={horsePageHref(race.horseSlug)}
            />
            {showTrainer ? (
              <>
                <View className="h-hair bg-hairline" style={{ marginStart: ROW_TEXT_START }} />
                <PageRow
                  icon="user"
                  caption={t('race.trainer')}
                  value={race.trainerName}
                  label={t('race.trainerLabel', { trainer: race.trainerName })}
                  href={trainerProfileHref(race.trainerId)}
                />
              </>
            ) : null}
          </View>
        </View>
      </ScrollView>
      <AndroidStatusBarStrip />
      <RaceBack />
    </View>
  );
}

/** Racecourse, name, day and how soon, then time, distance and class under a torn edge. */
function RaceTicket({ race }: { race: UpcomingRace }) {
  const { t, language } = useTranslation();
  const theme = useTheme();
  // Moves on at midnight, so a race page left open stops saying "Today".
  const today = useToday();
  const date = raceDayDate(race, language, true);
  const soon = raceCountdown(daysUntil(race.date, today), t, language);
  const soft = withAlpha(theme['on-primary'], 0.8);
  const metres = race.metres
    ? t('races.distance', {
        metres: formatNumber(race.metres, language),
      })
    : undefined;
  const label = [
    t('race.ticketLabel', { race: race.race, racecourse: race.racecourse, date }),
    soon,
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <View className="rounded-hero bg-primary">
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel={label}
        className="gap-xs p-edge"
      >
        <Text className="text-label" style={{ color: soft }}>
          {race.racecourse}
        </Text>
        <Text className="font-display text-hero text-on-primary">{race.race}</Text>
        <Text className="text-body text-on-primary">{date}</Text>
        {soon ? (
          <View
            className="mt-sm self-start rounded-full px-compact py-xs"
            style={{ backgroundColor: withAlpha(theme['on-primary'], 0.14) }}
          >
            <Text className="text-caption font-semibold text-on-primary">{soon}</Text>
          </View>
        ) : null}
      </View>
      <TornEdge />
      <View className="flex-row gap-compact p-edge">
        <TicketCell name={t('race.time')} value={race.time} />
        <TicketCell name={t('race.distance')} value={metres} />
        <TicketCell name={t('race.raceClass')} value={race.raceClass} />
      </View>
    </View>
  );
}

// Each bite's middle sits on the ticket's side: the line is inset by `edge`, and a bite is `lg` wide.
const BITE_START = -(spacing.edge + spacing.lg / 2);
const DASH = 2;
// Enough bars for the widest phone's ticket; the row is cut at the ticket's width.
const DASHES = Array.from({ length: Math.ceil(size.form / (spacing.sm * 2)) }, (_, dash) => dash);

/** A dashed line with a bite out of each side, as on a paper ticket. */
function TornEdge() {
  const line = withAlpha(useTheme()['on-primary'], 0.28);
  const bite = 'absolute -top-compact h-lg w-lg rounded-full bg-background';
  return (
    <View importantForAccessibility="no-hide-descendants" className="mx-edge">
      {/* Short bars, not a dashed border, which phones draw unevenly; the row is cut at the ticket's width. */}
      <View className="flex-row gap-sm overflow-hidden" style={{ height: DASH }}>
        {DASHES.map((dash) => (
          <View key={dash} style={{ width: spacing.sm, height: DASH, backgroundColor: line }} />
        ))}
      </View>
      <View className={bite} style={{ start: BITE_START }} />
      <View className={bite} style={{ end: BITE_START }} />
    </View>
  );
}

/** One fact of the race, or "Not added yet" when the trainer left it out. */
function TicketCell({ name, value }: { name: string; value: string | undefined }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const soft = withAlpha(theme['on-primary'], 0.8);
  return (
    <View accessible className="flex-1 gap-hair" style={{ minWidth: 0 }}>
      <Text className="text-caption" style={{ color: soft }}>
        {name}
      </Text>
      {value ? (
        <Text className="font-display text-section text-on-primary">{value}</Text>
      ) : (
        <Text className="text-caption" style={{ color: soft }}>
          {t('horses.notAdded')}
        </Text>
      )}
    </View>
  );
}
