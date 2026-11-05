import { useSafeAreaInsets, type EdgeInsets } from 'react-native-safe-area-context';

type Gaps = { top?: number; bottom?: number; side: number };

/** The maths, kept apart so it can be tested without a phone. */
export function safePadding(insets: EdgeInsets, { top, bottom, side }: Gaps) {
  return {
    // An edge that was not asked for gets no phone-size padding, so a strip does not grow downwards by accident.
    paddingTop: top === undefined ? 0 : insets.top + top,
    paddingBottom: bottom === undefined ? 0 : insets.bottom + bottom,
    // On the sides the larger of the two is enough: a corner or cutout already is the margin.
    paddingLeft: Math.max(insets.left, side),
    paddingRight: Math.max(insets.right, side),
  };
}

/**
 * Padding that keeps content clear of the notch, camera hole, home bar and rounded
 * corners. Each phone reports its own sizes, so they are read, never typed in. The gap
 * given is the space wanted beyond that.
 */
export function useSafePadding(gaps: Gaps) {
  return safePadding(useSafeAreaInsets(), gaps);
}
