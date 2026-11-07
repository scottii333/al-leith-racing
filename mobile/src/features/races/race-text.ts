import { translate, type Language } from '@/i18n';
import type { Race, RaceDay, VenueKey } from '@/lib/data/race-days';

const locale = (language: Language) => (language === 'ar' ? 'ar' : 'en-GB');

/** "Race 3" for a race without a name, otherwise its official name. */
export function raceTitle(race: Race, position: number, language: Language): string {
  return (
    race.name ??
    translate(language, 'races.raceNumber', { number: String(race.number ?? position + 1) })
  );
}

/** "Purebred Arabian • Group 3 • For 4YO+ • 2,200m • Turf • AED 111,000", as on the website. */
export function raceDetails(race: Race, language: Language): string {
  const number = (value: number) => new Intl.NumberFormat(locale(language)).format(value);
  const ages =
    'nh' in race.ages
      ? translate(language, 'races.ages.hemispheres', {
          nh: String(race.ages.nh),
          sh: String(race.ages.sh),
        })
      : translate(language, race.ages.plus ? 'races.ages.plus' : 'races.ages.only', {
          age: String(race.ages.age),
        });
  return [
    translate(language, `races.breeds.${race.breed}`),
    translate(language, `races.classes.${race.class}`, { band: race.band ?? '' }),
    ages,
    translate(language, 'races.distance', { metres: number(race.metres) }),
    translate(language, `races.surfaces.${race.surface}`),
    translate(language, 'races.prize', { amount: number(race.prize) }),
  ].join(' • ');
}

/** "Thu 12 Nov" for the day cards, or "Thursday 12 November 2026" for the day's heading. */
export function raceDayDate(day: RaceDay, language: Language, long = false): string {
  const date = new Date(`${day.date}T12:00:00Z`);
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale(language), { ...options, timeZone: 'UTC' }).format(date);
  if (!long) return part({ weekday: 'short', day: 'numeric', month: 'short' });
  // The weekday and the date are joined by a space, as on the website (no comma).
  return `${part({ weekday: 'long' })} ${part({ day: 'numeric', month: 'long', year: 'numeric' })}`;
}

/** "November 2026" for the calendar's heading. */
export function monthTitle(yearMonth: string, language: Language): string {
  return new Intl.DateTimeFormat(locale(language), {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${yearMonth}-15T12:00:00Z`));
}

type CountKey = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other';

/**
 * Which plural word to use, following the Unicode rules for English and Arabic. Written out here
 * because the phone's JavaScript engine (Hermes) does not have Intl.PluralRules.
 */
export function pluralForm(count: number, language: Language): CountKey {
  if (language === 'en') return count === 1 ? 'one' : 'other';
  const lastTwo = count % 100;
  if (count === 0) return 'zero';
  if (count === 1) return 'one';
  if (count === 2) return 'two';
  if (lastTwo >= 3 && lastTwo <= 10) return 'few';
  if (lastTwo >= 11) return 'many';
  return 'other';
}

/** "3 races", with the right Arabic form for 1, 2, 3 to 10 and 11 and more. */
export function raceCount(count: number, language: Language): string {
  return translate(language, `races.count.${pluralForm(count, language)}`, {
    count: String(count),
  });
}

/** Each racecourse's colour class, spelled out so the styling tool can find it. */
export const VENUE_DOT: Record<VenueKey, string> = {
  meydan: 'bg-venue-meydan',
  abudhabi: 'bg-venue-abudhabi',
  alain: 'bg-venue-alain',
  jebelali: 'bg-venue-jebelali',
  sharjah: 'bg-venue-sharjah',
};
