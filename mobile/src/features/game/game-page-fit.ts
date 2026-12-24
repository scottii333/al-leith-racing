import { size, spacing } from '@/constants/theme';

/** Part of the screen's height the picture takes, so Play and How to play show under it without scrolling. */
const HERO_PART = 0.527;
/** The narrowest column, at normal text size, that holds a step's longest word. */
const NARROWEST_STEP = 88;

/** The picture's height; on a small phone it stays tall enough for the horse and its rider. */
export function heroHeight(windowHeight: number): number {
  return Math.max(size.sheetPhoto, Math.round(windowHeight * HERO_PART));
}

/** One of three equal columns, as a fixed width: shared by flex they came out uneven after a text size change. */
export function stepWidth(width: number): number {
  return Math.floor((width - spacing.compact * 2) / 3);
}

type FitInput = {
  /** The width inside the page's side space. */
  width: number;
  /** The phone's text size setting, 1 when it is not raised (`useWindowDimensions().fontScale`). */
  fontScale: number;
};

/** Whether the three steps fit side by side; if not, they go one per row so no word is cut. */
export function stepsFitSideBySide({ width, fontScale }: FitInput): boolean {
  return stepWidth(width) >= NARROWEST_STEP * Math.max(1, fontScale);
}
