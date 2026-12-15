import { useEffect, useState } from 'react';

/** A wait shorter than this shows nothing, so a quick answer never flashes the shimmer (decision 0064). */
export const SHOW_AFTER_MS = 300;
/** Once shown, the shimmer stays at least this long, so it never flickers. */
export const STAY_AT_LEAST_MS = 500;

/**
 * What to change next and after how many milliseconds, or nothing to wait for. `shownSince` is
 * when the shimmer appeared, or nothing while it is hidden.
 */
export function nextSlowWaitStep(
  waiting: boolean,
  shownSince: number | null,
  now: number,
): { show: boolean; afterMs: number } | undefined {
  if (waiting && shownSince === null) return { show: true, afterMs: SHOW_AFTER_MS };
  if (!waiting && shownSince !== null) {
    return { show: false, afterMs: Math.max(0, STAY_AT_LEAST_MS - (now - shownSince)) };
  }
  return undefined;
}

/** True when the shimmer should show: the wait has passed 0.3 seconds, or it showed less than half a second ago. */
export function useSlowWait(waiting: boolean): boolean {
  const [shownSince, setShownSince] = useState<number | null>(null);

  useEffect(() => {
    const step = nextSlowWaitStep(waiting, shownSince, Date.now());
    if (!step) return undefined;
    const timer = setTimeout(() => setShownSince(step.show ? Date.now() : null), step.afterMs);
    return () => clearTimeout(timer);
  }, [waiting, shownSince]);

  return shownSince !== null;
}
