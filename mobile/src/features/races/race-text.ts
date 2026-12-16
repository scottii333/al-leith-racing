import type { Language } from '@/i18n';
import type { UpcomingRace } from '@/lib/api/races';
import type { RaceDay } from '@/lib/data/race-days';

const locale = (language: Language) => (language === 'ar' ? 'ar' : 'en-GB');

/** "Thu 12 Nov" for the day cards, or "Thursday 12 November 2026" for the day's heading. */
export function raceDayDate(day: Pick<RaceDay, 'date'>, language: Language, long = false): string {
  const date = new Date(`${day.date}T12:00:00Z`);
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale(language), { ...options, timeZone: 'UTC' }).format(date);
  if (!long) return part({ weekday: 'short', day: 'numeric', month: 'short' });
  // The weekday and the date are joined by a space, as on the website (no comma).
  return `${part({ weekday: 'long' })} ${part({ day: 'numeric', month: 'long', year: 'numeric' })}`;
}

type CountKey = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other';

/**
 * Which plural word to use, following the Unicode rules for English and Arabic. Written out here
 * because the phone's JavaScript engine (Hermes) does not have Intl.PluralRules.
 */
export function pluralForm(count: number, language: Language): CountKey {
  // English has no zero form in the Unicode rules, but "No horses" reads better than "0 horses".
  if (language === 'en') return count === 0 ? 'zero' : count === 1 ? 'one' : 'other';
  const lastTwo = count % 100;
  if (count === 0) return 'zero';
  if (count === 1) return 'one';
  if (count === 2) return 'two';
  if (lastTwo >= 3 && lastTwo <= 10) return 'few';
  if (lastTwo >= 11) return 'many';
  return 'other';
}

/** "1,600m · 14:30 · Group 3": only the parts the trainer filled in. */
export function raceExtras(
  race: Pick<UpcomingRace, 'time' | 'metres' | 'raceClass'>,
  distance: (metres: string) => string,
  language: Language,
): string {
  const metres = race.metres
    ? distance(new Intl.NumberFormat(locale(language)).format(race.metres))
    : undefined;
  return [metres, race.time, race.raceClass].filter(Boolean).join(' · ');
}
