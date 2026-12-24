type SideScroll = {
  contentOffset: { x: number };
  contentSize: { width: number };
  layoutMeasurement: { width: number };
};

/**
 * How far a sideways list has moved from its first page. Both phones measure from the left edge,
 * so in Arabic, where the first page is on the right, the distance is counted from the other end.
 */
export function scrolledFromStart(event: SideScroll, rightToLeft: boolean): number {
  'worklet';
  const { contentOffset, contentSize, layoutMeasurement } = event;
  if (!rightToLeft) return contentOffset.x;
  return contentSize.width - layoutMeasurement.width - contentOffset.x;
}

/**
 * Which page is showing, from how far a sideways list has scrolled. Pages past either end count
 * as the first or last one.
 */
// Runs on the animation thread too ('worklet'), so it must stay a plain calculation.
export function pageAt(offset: number, step: number, count: number): number {
  'worklet';
  if (step <= 0 || count <= 0) return 0;
  return Math.min(count - 1, Math.max(0, Math.round(offset / step)));
}
