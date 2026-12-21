import { spacing } from '@/constants/theme';

/**
 * The widest short thing a box holds at normal text: a chosen date such as "30 Sep 2026" in
 * English, or with an Arabic month name. These are estimates from the 17 point body text, not
 * measured on a phone.
 */
const WIDEST_WORDS = { en: 92, ar: 108 } as const;

/** The grey pill around a chosen date takes the medium space on each side. */
const PILL_SPACE = spacing.md * 2;

type FitInput = {
  /** The phone's text size setting, 1 when it is not raised (`useWindowDimensions().fontScale`). */
  fontScale: number;
  /** The window's width in points. */
  width: number;
  /** Arabic words are wider than English ones, so a pair falls back sooner. */
  arabic?: boolean;
};

/**
 * Whether two short boxes fit side by side: each box gets half of the row, and its inside must
 * hold the widest short words at this text size. If not, they go one per row so nothing is cut.
 */
export function fitsTwoToARow({ fontScale, width, arabic = false }: FitInput): boolean {
  const half = (width - spacing.md * 3) / 2;
  const inside = half - spacing.md * 2 - 2;
  const needed = WIDEST_WORDS[arabic ? 'ar' : 'en'] * Math.max(1, fontScale) + PILL_SPACE;
  return inside >= needed;
}
