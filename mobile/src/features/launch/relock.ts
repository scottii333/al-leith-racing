import { Keyboard, AppState, type AppStateStatus } from 'react-native';

import { biometricUnlockIsOn } from '@/lib/auth';
import { getSession } from '@/lib/session';

import { isAppLocked, setAppCovered } from './app-lock';

/**
 * How long the app may stay in the background before Face ID is asked again. Short enough that a
 * handed-over phone is safe, long enough that a quick look at a message does not interrupt anyone.
 */
export const RELOCK_AFTER_MS = 60_000;

/** A clock set back makes the time away negative, so it counts as long enough. */
export function awayLongEnough(awayMs: number): boolean {
  return awayMs < 0 || awayMs >= RELOCK_AFTER_MS;
}

type Parts = {
  now: () => number;
  faceIdIsOn: () => Promise<boolean>;
  hasSession: () => boolean;
  isLocked: () => boolean;
  cover: () => void;
};

/**
 * Reacts to the app going to the background and coming back. Only a real background counts: the
 * Face ID prompt and the app switcher only make the app inactive for a moment.
 */
export function createRelockWatcher(parts: Parts) {
  let leftAt: number | undefined;
  const mayCover = () => parts.hasSession() && !parts.isLocked();
  return async function onChange(state: AppStateStatus): Promise<void> {
    if (state === 'background') leftAt ??= parts.now();
    if (state !== 'active' || leftAt === undefined) return;
    const away = parts.now() - leftAt;
    leftAt = undefined;
    if (!awayLongEnough(away) || !mayCover()) return;
    // Asked fresh each time: the switch may have been turned off since the app opened.
    if (!(await parts.faceIdIsOn().catch(() => false))) return;
    if (mayCover()) parts.cover();
  };
}

let watching = false;

/** Starts watching once per app start, from the start-up. */
export function startRelockWatch() {
  if (watching) return;
  watching = true;
  const onChange = createRelockWatcher({
    now: Date.now,
    faceIdIsOn: biometricUnlockIsOn,
    hasSession: () => getSession() !== undefined,
    isLocked: isAppLocked,
    cover: () => {
      // A keyboard left open would stay above the unlock screen.
      Keyboard.dismiss();
      setAppCovered(true);
    },
  });
  AppState.addEventListener('change', (state) => void onChange(state));
}
