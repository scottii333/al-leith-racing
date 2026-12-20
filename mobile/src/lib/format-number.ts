import type { Language } from '@/i18n';
import { intlLocale } from '@/lib/intl-locale';

/** A whole number with the thousands marks of the language, for example "1,554,510". */
export function formatNumber(value: number, language: Language): string {
  return new Intl.NumberFormat(intlLocale(language)).format(value);
}
