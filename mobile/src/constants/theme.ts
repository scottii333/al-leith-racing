import { vars } from 'nativewind';

import tokens from './tokens.json';

/**
 * Colours for code that cannot use a style class, such as the loading spinner or
 * the title bar. Screens use classes instead. All values come from tokens.json.
 */
export const palette = tokens.colors;

/** Gaps and padding as numbers, for code (not style classes) that needs them, such as safe-area padding. */
export const spacing = tokens.spacing;

/** Fixed sizes (such as the height of a button) for code that cannot use a style class. */
export const size = tokens.size;

export const radius = tokens.radius;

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
