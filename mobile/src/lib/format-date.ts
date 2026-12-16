import type { Language } from '@/i18n';

/** "1 Nov 2026" in English, the Arabic form in Arabic. The date is read as written, with no time zone shift. */
export function formatDate(isoDate: string, language: Language): string {
  return new Intl.DateTimeFormat(language === 'ar' ? 'ar' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

/**
 * The day and time of a moment, in the phone's own time zone, 12-hour ("16 Dec 2026, 6:42 pm").
 * People read it in the UAE, the UK and elsewhere, so it follows each phone's clock, not ours.
 * The two parts are joined here because phones differ on the word between them ("at" or a comma).
 */
export function formatMoment(moment: string, language: Language): string {
  const locale = language === 'ar' ? 'ar' : 'en-GB';
  const at = new Date(moment);
  const day = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(at);
  const time = new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(at);
  return `${day}${language === 'ar' ? '، ' : ', '}${time}`;
}

/** Today as "Friday 6 November" (or the Arabic form), for the small label above Home's title. */
export function formatToday(language: Language, today: Date = new Date()): string {
  return new Intl.DateTimeFormat(language === 'ar' ? 'ar' : 'en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(today);
}
