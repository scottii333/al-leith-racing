/** Two taps this close together count as a double-tap, the same window the phones use. */
export const DOUBLE_TAP_MS = 300;

/** True when this tap follows the last one closely enough to be a double-tap. */
export function isDoubleTap(lastTap: number, now: number): boolean {
  return lastTap > 0 && now - lastTap <= DOUBLE_TAP_MS;
}
