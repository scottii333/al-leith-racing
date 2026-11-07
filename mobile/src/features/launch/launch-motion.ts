/** The crest on the phone's launch screen: 120 points wide, in the middle (app.json, expo-splash-screen). */
export const CREST = 120;
/** The brand mark at the top of the Welcome screen (src/features/home/brand-mark.tsx). */
export const MARK = 48;

/** When each part moves, in milliseconds from the moment the app is ready. About two seconds in all. */
export const TIMING = {
  nameIn: 250,
  hold: 1000,
  glide: 760,
  backgroundOutAt: 1150,
  backgroundOut: 450,
  crestOut: 120,
} as const;

type Screen = { width: number; height: number; markLeft: number; markTop: number };

/**
 * How far the crest moves and how much it shrinks to land exactly on the Welcome screen's brand
 * mark: from the middle of the screen to the mark's middle, from 120 to 48 points.
 */
export function crestGlide({ width, height, markLeft, markTop }: Screen) {
  return {
    dx: markLeft + MARK / 2 - width / 2,
    dy: markTop + MARK / 2 - height / 2,
    scale: MARK / CREST,
  };
}

/** The brand mark's left edge: at the start side, so on the right in Arabic. */
export function markLeft(
  width: number,
  side: { left: number; right: number },
  rightToLeft: boolean,
) {
  return rightToLeft ? width - side.right - MARK : side.left;
}
