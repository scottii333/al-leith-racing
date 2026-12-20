import type { Language } from '@/i18n';

/**
 * The one place that turns the app's language into an Intl locale. Arabic is pinned to Latin digits
 * (0-9) and the Gregorian calendar, so every number reads the same on every phone, as counts already do.
 */
export function intlLocale(language: Language): string {
  return language === 'ar' ? 'ar-u-ca-gregory-nu-latn' : 'en-GB';
}
