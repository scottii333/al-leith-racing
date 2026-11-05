import { palette, withAlpha } from '@/constants/theme';

const scrim = palette.dark['hero-scrim'];

/** Dark at the top and bottom of a photo, so white words and buttons can be read on any photo. */
export const FADE_OVER_PHOTO = `linear-gradient(to bottom, ${withAlpha(scrim, 0.55)} 0%, ${withAlpha(scrim, 0.05)} 25%, ${withAlpha(scrim, 0.35)} 55%, ${withAlpha(scrim, 0.92)} 100%)`;
