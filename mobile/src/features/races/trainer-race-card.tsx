import { Text, View } from 'react-native';

import { useTranslation, type Language } from '@/i18n';
import type { TrainerRace } from '@/lib/data/trainer-races';

/** What the card shows, from a race on this phone or one from our server. */
type RaceOnCard = Pick<
  TrainerRace,
  'horse' | 'race' | 'racecourse' | 'date' | 'time' | 'metres' | 'raceClass'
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

/** "1,600m · 14:30 · Group 3": only the parts the trainer filled in. */
export function raceExtras(
  race: RaceOnCard,
  distance: (metres: string) => string,
  language: Language,
): string {
  const metres = race.metres
    ? distance(new Intl.NumberFormat(locale(language)).format(race.metres))
    : undefined;
  return [metres, race.time, race.raceClass].filter(Boolean).join(' · ');
}

type TrainerRaceCardProps = {
  race: RaceOnCard;
  /** The trainer's full name, shown above the horse where every trainer's races are listed. */
  trainer?: string;
};

/** One race a trainer added: a date tile, the horse, the race and racecourse, then the extras. */
export function TrainerRaceCard({ race, trainer }: TrainerRaceCardProps) {
  const { t, language } = useTranslation();
  const { month, day, long } = dateParts(race.date, language);
  const extras = raceExtras(race, (metres) => t('races.distance', { metres }), language);

  return (
    <View
      accessible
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
      className="flex-row items-center gap-compact rounded-card border border-hairline bg-surface p-compact"
    >
      <View className="min-w-touch items-center rounded-lg bg-tint px-sm py-xs">
        <Text className="text-caption font-semibold uppercase text-muted">{month}</Text>
        <Text className="font-display text-section text-foreground">{day}</Text>
      </View>
      <View className="flex-1 gap-hair">
        {trainer ? (
          <Text className="text-caption font-semibold text-primary" numberOfLines={1}>
            {trainer}
          </Text>
        ) : null}
        <Text className="text-label font-semibold text-foreground">{race.horse}</Text>
        <Text className="text-caption text-muted">
          {race.race} · {race.racecourse}
        </Text>
        {extras ? <Text className="text-caption text-muted">{extras}</Text> : null}
      </View>
    </View>
  );
}
