import { useState } from 'react';
import { Keyboard } from 'react-native';

/** How long a quick action ignores a second tap, so a double tap cannot save twice. */
export const SETTLE_MS = 500;

/**
 * Runs an action once per tap, after `first`. While a promise runs, taps are ignored and `onBusy`
 * is told, so the button can show a spinner; a quick action ignores taps for a moment.
 */
export function createPressGuard(
  onBusy: (busy: boolean) => void,
  wait: (done: () => void, ms: number) => unknown = setTimeout,
  first: () => void = () => undefined,
) {
  let locked = false;
  const unlock = () => {
    locked = false;
  };

  return (action: () => unknown) => {
    if (locked) return;
    locked = true;
    first();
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

/**
 * A tap handler that cannot run twice at once, and whether its action is still running. Each tap
 * closes the keyboard first: boxes keep it open for taps on buttons, so a save would leave it up.
 */
export function usePressOnce(action?: () => unknown) {
  const [busy, setBusy] = useState(false);
  const [guard] = useState(() => createPressGuard(setBusy, setTimeout, () => Keyboard.dismiss()));
  return { busy, press: () => (action ? guard(action) : undefined) };
}

/**
 * Lets one piece of work run at a time and gives back its answer; a call made while one runs is
 * dropped and gives nothing. For a screen whose actions must never overlap, such as Forgot password.
 */
export function oneAtATime() {
  let running = false;
  return async <T>(work: () => Promise<T>): Promise<T | undefined> => {
    if (running) return undefined;
    running = true;
    try {
      return await work();
    } finally {
      running = false;
    }
  };
}
