import { vars } from 'nativewind';

import tokens from './tokens.json';

/**
 * Colours for code that cannot use a style class, such as the loading spinner or
 * the title bar. Screens use classes instead. All values come from tokens.json.
 */
export const palette = tokens.colors;

export type ThemeScheme = keyof typeof palette;
export type ThemeColor = keyof typeof palette.light;
export type Palette = Record<ThemeColor, string>;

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
