import { type Href, Link } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { caretForward } from '@/components/ui/arrow-icons';
import { Icon, type IconName } from '@/components/ui/icon';
import { size, spacing, withAlpha } from '@/constants/theme';
import { guardLinkPress } from '@/hooks/use-open-screen';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import type { UpcomingRace } from '@/lib/api/races';

import { RaceBack } from './race-back';
import { horsePageHref, trainerProfileHref } from './race-links';
import { raceDayDate } from './race-text';
import { daysUntil, raceCountdown, uaeToday } from './race-when';

type RacePageProps = {
  race: UpcomingRace;
  /** Owners and the admin see every trainer's races, so the trainer is named; a trainer sees their own. */
  showTrainer: boolean;
};

/** One race (decision 0073): the race as a navy ticket, then rows that open its horse and trainer. */
export function RacePage({ race, showTrainer }: RacePageProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { paddingLeft, paddingRight } = useSafePadding({ side: spacing.md });

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{
          paddingTop: insets.top + spacing.sm + size.touch + spacing.md,
          paddingBottom: insets.bottom + size.tabBar + spacing.xl,
          paddingLeft,
          paddingRight,
        }}
      >
        <View className="w-full gap-lg self-center tablet:max-w-form">
          <RaceTicket race={race} />
          <View className="overflow-hidden rounded-card border border-hairline bg-surface">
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
      <RaceBack />
    </View>
  );
}

/** Racecourse, name, day and how soon, then time, distance and class under a torn edge. */
function RaceTicket({ race }: { race: UpcomingRace }) {
  const { t, language } = useTranslation();
  const theme = useTheme();
  const date = raceDayDate(race, language, true);
  const soon = raceCountdown(daysUntil(race.date, uaeToday()), t, language);
  const soft = withAlpha(theme['on-primary'], 0.8);
  const metres = race.metres
    ? t('races.distance', {
        metres: new Intl.NumberFormat(language === 'ar' ? 'ar' : 'en-GB').format(race.metres),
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
// Enough bars for the widest ticket, a tablet's form width.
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

type PageRowProps = {
  icon: IconName;
  caption: string;
  value: string;
  label: string;
  /** The page the row opens; without one the row only names. */
  href?: Href;
};

// The words of a row start after its padding, its round icon and the gap; the line between rows starts there too.
const ROW_TEXT_START = spacing.md + size.control + spacing.compact;

/** A row under the ticket: a round icon, what it is, the name, and an arrow when it opens a page. */
function PageRow({ icon, caption, value, label, href }: PageRowProps) {
  const theme = useTheme();
  const content = (
    <>
      <View
        className="items-center justify-center rounded-full bg-tint"
        style={{ width: size.control, height: size.control }}
      >
        <Icon name={icon} size={22} color={theme.primary} />
      </View>
      <View className="flex-1 gap-hair" style={{ minWidth: 0 }}>
        <Text className="text-caption text-muted">{caption}</Text>
        <Text className="text-body font-semibold text-foreground" numberOfLines={1}>
          {value}
        </Text>
      </View>
    </>
  );
  const row = 'flex-row items-center gap-compact px-md py-compact';
  const tall = { minHeight: size.control + spacing.compact * 2 };

  if (!href) {
    return (
      <View accessible accessibilityLabel={label} className={row} style={tall}>
        {content}
      </View>
    );
  }
  return (
    <Link href={href} onPress={guardLinkPress} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        className={`${row} active:opacity-70`}
        style={tall}
      >
        {content}
        <Icon name={caretForward()} size={16} color={theme.muted} />
      </Pressable>
    </Link>
  );
}
