import type { Language } from '@/i18n';

/** A whole number with the thousands marks of the language, for example "1,554,510". */
export function formatNumber(value: number, language: Language): string {
  return new Intl.NumberFormat(language === 'ar' ? 'ar' : 'en-GB').format(value);
}
