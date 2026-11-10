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
