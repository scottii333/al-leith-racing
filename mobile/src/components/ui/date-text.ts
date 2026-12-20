import type { Language } from '@/i18n';
import { intlLocale } from '@/lib/intl-locale';

/** "18 Dec 2026" or "16:53", the words inside the grey pill of a chosen date or time. */
export function dateText(value: Date, mode: 'date' | 'time', language: Language): string {
  const locale = intlLocale(language);
  const options: Intl.DateTimeFormatOptions =
    mode === 'date'
      ? { day: 'numeric', month: 'short', year: 'numeric' }
      : { hour: '2-digit', minute: '2-digit', hour12: false };
  return new Intl.DateTimeFormat(locale, options).format(value);
}
