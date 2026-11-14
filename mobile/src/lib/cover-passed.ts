/**
 * True once a page has scrolled far enough that its top photo or cover is hidden behind the
 * top bar, so the bar must show its own background. `barHeight` includes the clock area.
 */
// Runs on the animation thread too ('worklet'), so it must stay a plain calculation.
export function coverPassed(offset: number, coverHeight: number, barHeight: number): boolean {
  'worklet';
  return offset >= coverHeight - barHeight;
}
