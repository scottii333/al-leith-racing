import { Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { Eyebrow } from '@/components/ui/eyebrow';
import { caretForward } from '@/components/ui/arrow-icons';
import { Icon } from '@/components/ui/icon';
import { guardLinkPress } from '@/hooks/use-open-screen';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation, type Language } from '@/i18n';
import type { UpcomingRace } from '@/lib/api/races';

import { raceExtras } from './race-text';

/** What the card shows of a race from our server. */
type RaceOnCard = Pick<
  UpcomingRace,
  'key' | 'horse' | 'race' | 'racecourse' | 'date' | 'time' | 'metres' | 'raceClass'
>;

const locale = (language: Language) => (language === 'ar' ? 'ar' : 'en-GB');

/** "Nov" and "22" for the date tile, read as written (no time zone shift). */
function dateParts(iso: string, language: Language) {
  const date = new Date(`${iso}T12:00:00Z`);
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale(language), { ...options, timeZone: 'UTC' }).format(date);
  return {
    month: part({ month: 'short' }),
    day: part({ day: 'numeric' }),
    long: part({ dateStyle: 'long' }),
  };
}

type TrainerRaceCardProps = {
  race: RaceOnCard;
  /** The trainer's full name, shown above the horse where every trainer's races are listed. */
  trainer?: string;
};

/** One race a trainer added: a date tile, the horse, the race and racecourse, then the extras. Opens the race's page. */
export function TrainerRaceCard({ race, trainer }: TrainerRaceCardProps) {
  const { t, language } = useTranslation();
  const theme = useTheme();
  const { month, day, long } = dateParts(race.date, language);
  const extras = raceExtras(race, (metres) => t('races.distance', { metres }), language);

  return (
    <Link href={`/members/race/${encodeURIComponent(race.key)}`} onPress={guardLinkPress} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[
          trainer,
          t('trainerRaces.cardLabel', {
            horse: race.horse,
            race: race.race,
            racecourse: race.racecourse,
            date: long,
          }),
          extras,
        ]
          .filter(Boolean)
          .join('. ')}
        className="flex-row items-center gap-compact rounded-card border border-hairline bg-surface p-compact active:opacity-70"
      >
        <View className="min-w-touch items-center rounded-tile bg-tint px-xs py-xs">
          <Eyebrow spacing="wider" className="text-month text-muted">
            {month}
          </Eyebrow>
          <Text className="font-display text-section-lg text-foreground">{day}</Text>
        </View>
        <View className="flex-1 gap-hair">
          {trainer ? (
            <Text className="text-label text-primary" numberOfLines={1}>
              {trainer}
            </Text>
          ) : null}
          <Text className="text-label font-semibold text-foreground">{race.horse}</Text>
          <Text className="text-caption text-muted">
            {race.race} · {race.racecourse}
          </Text>
          {extras ? <Text className="text-caption text-muted">{extras}</Text> : null}
        </View>
        <Icon name={caretForward()} size={18} color={theme.muted} />
      </Pressable>
    </Link>
  );
}
