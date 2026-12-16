import type { Language } from '@/i18n';
import { formatNumber } from '@/lib/format-number';

/** Above this the bell says "99+", so the red number stays small. */
export const BELL_MAX = 99;

/** The figures on the bell, or nothing when there is nothing unread (or the count is not known yet). */
export function bellNumber(count: number | undefined, language: Language): string | undefined {
  if (count === undefined || count <= 0) return undefined;
  if (count > BELL_MAX) return `${formatNumber(BELL_MAX, language)}+`;
  return formatNumber(count, language);
}
