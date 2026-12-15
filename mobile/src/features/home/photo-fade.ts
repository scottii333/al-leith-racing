import { palette, withAlpha } from '@/constants/theme';

const scrim = palette.dark['hero-scrim'];

/** Dark at the top and bottom of a photo, so white words and buttons can be read on any photo. */
export const FADE_OVER_PHOTO = `linear-gradient(to bottom, ${withAlpha(scrim, 0.55)} 0%, ${withAlpha(scrim, 0.05)} 25%, ${withAlpha(scrim, 0.35)} 55%, ${withAlpha(scrim, 0.92)} 100%)`;

/** A fade only at the bottom, for cards where the words sit at the bottom. */
export const FADE_AT_BOTTOM = `linear-gradient(to bottom, ${withAlpha(scrim, 0)} 30%, ${withAlpha(scrim, 0.9)} 100%)`;

/** A taller, darker fade for a card with words and a button at the bottom, so white words stay readable (WCAG 1.4.3). */
export const FADE_UNDER_ACTION = `linear-gradient(to bottom, ${withAlpha(scrim, 0)} 25%, ${withAlpha(scrim, 0.8)} 55%, ${withAlpha(scrim, 0.92)} 100%)`;

/** The see-through dark colour behind a small label that sits on a photo. */
export const LABEL_BACKGROUND = withAlpha(scrim, 0.6);
