import type { ViewStyle } from 'react-native';

import type { Palette } from '@/constants/theme';

type FieldState = { error?: boolean; focused?: boolean; disabled?: boolean };

/**
 * One look for every box you type in or choose from, so forms never drift apart (decision 0070).
 * The soft fill alone is too faint to find, so the thin edge is what passes the 3 to 1 rule (WCAG 1.4.11).
 */
export function fieldBoxClass({ error, focused, disabled }: FieldState): string {
  const edge = error ? 'border-error' : focused ? 'border-primary' : 'border-field-edge';
  return `min-h-control rounded-lg border bg-field px-md ${edge} ${disabled ? 'opacity-40' : 'opacity-100'}`;
}

/** A shadow draws the second line, so the box looks thicker while typing or wrong without moving anything. */
export function fieldBoxStyle({ error, focused }: FieldState, theme: Palette): ViewStyle {
  const ring = error ? theme.error : focused ? theme.primary : undefined;
  return { borderCurve: 'continuous', boxShadow: ring ? `0 0 0 1px ${ring}` : undefined };
}
