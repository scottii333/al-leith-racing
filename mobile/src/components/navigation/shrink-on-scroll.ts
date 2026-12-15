/** Nearer the top than this, the menu is always full size. */
export const TOP_ZONE = 40;

/** How far the page must move one way before the menu changes, so small wobbles do nothing. */
export const STEP = 8;

export type ShrinkState = {
  shrunk: boolean;
  /** Where the page was the last time the menu changed or the direction was settled. */
  anchorY: number;
};

/**
 * The menu after the page scrolls to `y`: smaller while scrolling down, full size while scrolling
 * up or near the top (like Instagram). Runs on the animation thread, hence "worklet".
 */
export function nextShrink(state: ShrinkState, y: number): ShrinkState {
  'worklet';
  if (y < TOP_ZONE) return { shrunk: false, anchorY: y };
  const moved = y - state.anchorY;
  if (moved > STEP) return { shrunk: true, anchorY: y };
  if (moved < -STEP) return { shrunk: false, anchorY: y };
  return state;
}
