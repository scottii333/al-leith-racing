import { vars } from 'nativewind';
import type { TextStyle } from 'react-native';

import tokens from './tokens.json';

/**
 * Colours from tokens.json for code that cannot use a style class, such as the loading spinner or
 * the title bar. Screens use classes instead.
 */
export const palette = tokens.colors;

/** Gaps and padding as numbers, for code (not style classes) that needs them, such as safe-area padding. */
export const spacing = tokens.spacing;

/** Fixed sizes (such as the height of a button) for code that cannot use a style class. */
export const size = tokens.size;

export const radius = tokens.radius;

/** How much a big title may grow with the phone's text size; past this it would not fit its cover. */
export const DISPLAY_MAX_SCALE = 1.3;

/**
 * Text style for one-line typing boxes. It sets only the body size, because a fixed line height
 * makes iPhone cut the top or bottom of the typed words (worst in Arabic and with larger text).
 */
export const inputText: TextStyle = {
  fontSize: tokens.typography.body.size,
  includeFontPadding: false,
  textAlignVertical: 'center',
};

/** The big figure in a tile of the stable numbers: digits of equal width, so the thousands marks line up between tiles. */
export const figureText: TextStyle = {
  fontSize: tokens.typography.figure.size,
  fontWeight: '600',
  fontVariant: ['tabular-nums'],
  includeFontPadding: false,
  textAlignVertical: 'center',
};

/** Text style for typing boxes with several lines: the words start at the top. */
export const multilineInputText: TextStyle = {
  includeFontPadding: false,
  textAlignVertical: 'top',
};

export type ThemeScheme = keyof typeof palette;
export type ThemeColor = keyof typeof palette.light;
export type Palette = Record<ThemeColor, string>;

/** A colour from tokens.json with see-through added, for example for a fade over a photo. */
export function withAlpha(hex: string, alpha: number): string {
  const [red, green, blue] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

function toVariables(colors: Palette) {
  return vars(
    Object.fromEntries(Object.entries(colors).map(([name, value]) => [`--color-${name}`, value])),
  );
}

/** Applied once on the main view so every colour class knows its light or dark value. */
export const themeVariables: Record<ThemeScheme, ReturnType<typeof vars>> = {
  light: toVariables(palette.light),
  dark: toVariables(palette.dark),
};
