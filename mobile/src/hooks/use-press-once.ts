import { useState } from 'react';

/** How long a quick action ignores a second tap, so a double tap cannot save twice. */
export const SETTLE_MS = 500;

/**
 * Runs an action once per tap. While an action that waits (a promise) runs, more taps are ignored
 * and `onBusy` is told, so the button can show a spinner; a quick action ignores taps for a moment.
 */
export function createPressGuard(
  onBusy: (busy: boolean) => void,
  wait: (done: () => void, ms: number) => unknown = setTimeout,
) {
  let locked = false;
  const unlock = () => {
    locked = false;
  };

  return (action: () => unknown) => {
    if (locked) return;
    locked = true;
    let result: unknown;
    try {
      result = action();
    } catch (error) {
      unlock();
      throw error;
    }
    if (!(result instanceof Promise)) {
      wait(unlock, SETTLE_MS);
      return;
    }
    onBusy(true);
    // The action handles its own errors; a failure it lets through still frees the button.
    void result.finally(() => {
      unlock();
      onBusy(false);
    });
  };
}

/** A tap handler that cannot run twice at once, and whether its action is still running. */
export function usePressOnce(action?: () => unknown) {
  const [busy, setBusy] = useState(false);
  const [guard] = useState(() => createPressGuard(setBusy));
  return { busy, press: () => (action ? guard(action) : undefined) };
}
