import { bellNumber } from '@/features/notifications/bell-number';
import { type Language, translate } from '@/i18n';

/** The Updates tab's red number and its name for screen readers, such as "Updates, 3 new". */
export function updatesTab(count: number | undefined, language: Language) {
  // The same rule as the bell: nothing at 0, and "99+" above 99 (our server stops counting at 100).
  const badge = bellNumber(count, language);
  const label = badge
    ? translate(language, 'members.tabs.homeNew', { count: badge })
    : translate(language, 'members.tabs.home');
  return { badge, label };
}
