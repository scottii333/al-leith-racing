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

/** The day a moment fell on, in the phone's own time zone, written like `formatDate` ("16 Dec 2026"). */
export function formatDayOf(moment: string, language: Language): string {
  return new Intl.DateTimeFormat(language === 'ar' ? 'ar' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(moment));
}

/** Today as "Friday 6 November" (or the Arabic form), for the small label above Home's title. */
export function formatToday(language: Language, today: Date = new Date()): string {
  return new Intl.DateTimeFormat(language === 'ar' ? 'ar' : 'en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(today);
}
