import type { ViewStyle } from 'react-native';

import type { Palette } from '@/constants/theme';

/** The corner: 16 for every box, 20 for the update's text, a full pill for the comment line. */
export type FieldRadius = 'lg' | 'card' | 'full';

type FieldState = {
  error?: boolean;
  focused?: boolean;
  disabled?: boolean;
  radius?: FieldRadius;
  /** The search bar's slimmer box (46 high, 14 inside), as the canvas draws it. */
  slim?: boolean;
};

// Whole class names, so the styling tool can find them.
const RADIUS: Record<FieldRadius, string> = {
  lg: 'rounded-lg',
  card: 'rounded-card',
  full: 'rounded-full',
};

/**
 * One look for every box you type in or choose from, so forms never drift apart (decision 0070).
 * The soft fill alone is too faint to find, so the thin edge is what passes the 3 to 1 rule (WCAG 1.4.11).
 */
export function fieldBoxClass({
  error,
  focused,
  disabled,
  radius = 'lg',
  slim,
}: FieldState): string {
  const edge = error ? 'border-error' : focused ? 'border-primary' : 'border-field-edge';
  const size = slim ? 'min-h-search px-inset' : 'min-h-control px-md';
  return `${size} ${RADIUS[radius]} border bg-field ${edge} ${disabled ? 'opacity-40' : 'opacity-100'}`;
}

/** A shadow draws the second line, so the box looks thicker while typing or wrong without moving anything. */
export function fieldBoxStyle({ error, focused }: FieldState, theme: Palette): ViewStyle {
  const ring = error ? theme.error : focused ? theme.primary : undefined;
  return { borderCurve: 'continuous', boxShadow: ring ? `0 0 0 1px ${ring}` : undefined };
}

/** Which label look a choice box takes: forms like the text boxes, or the New update screen's muted one. */
export type FieldTone = 'form' | 'plain';

const LABEL_LOOK = {
  form: { gap: 'gap-xs', text: 'text-foreground' },
  plain: { gap: 'gap-sm', text: 'text-muted' },
} as const satisfies Record<FieldTone, { gap: string; text: string }>;

/** The gap under the label (for the wrapper) and the label's colour (for the words). */
export function fieldLabelLook(tone: FieldTone): { gap: string; text: string } {
  return LABEL_LOOK[tone];
}
