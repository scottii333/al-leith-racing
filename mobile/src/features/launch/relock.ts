import { setStatusBarStyle } from 'expo-status-bar';
import { Keyboard, AppState, Platform, type AppStateStatus } from 'react-native';

import { biometricUnlockIsOn } from '@/lib/auth';
import { getSession } from '@/lib/session';
import { systemPromptIsOpen } from '@/lib/system-prompt';

import {
  hidesFromSwitcher,
  isAppCovered,
  isAppLocked,
  setAppCovered,
  setAppHidden,
} from './app-lock';
import { releaseHeldPage } from './held-page';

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
  release: () => void;
};

/**
 * Reacts to the app going to the background and coming back. Only a real background counts: the
 * Face ID prompt and the app switcher only make the app inactive for a moment.
 */
export function createRelockWatcher(parts: Parts) {
  let leftAt: number | undefined;
  const mayCover = () => parts.hasSession() && !parts.isLocked();
  async function onChange(state: AppStateStatus): Promise<void> {
    if (state === 'background') leftAt ??= parts.now();
    if (state !== 'active' || leftAt === undefined) return;
    const since = leftAt;
    // Asked fresh each time: the switch may have been turned off since the app opened. A fault locks.
    const due = isDue() && (await parts.faceIdIsOn().catch(() => true));
    // Cleared only now, so a link arriving while Face ID is checked still waits.
    if (leftAt === since) leftAt = undefined;
    if (due && mayCover()) parts.cover();
    else parts.release();
  }
  /** Away long enough that the lock is about to be drawn, unless Face ID turns out to be off. */
  function isDue(): boolean {
    return leftAt !== undefined && awayLongEnough(parts.now() - leftAt) && mayCover();
  }
  return { onChange, isDue };
}

let watcher: ReturnType<typeof createRelockWatcher> | undefined;

/** True while a page opened from outside must wait: locked by the cover, or about to be. */
export function mustWaitForUnlock(): boolean {
  return isAppCovered() || (watcher?.isDue() ?? false);
}

/** Starts watching once per app start, from the start-up. */
export function startRelockWatch() {
  if (watcher) return;
  const { onChange } = (watcher = createRelockWatcher({
    now: Date.now,
    faceIdIsOn: biometricUnlockIsOn,
    hasSession: () => getSession() !== undefined,
    isLocked: isAppLocked,
    cover: () => {
      // A keyboard left open would stay above the unlock screen.
      Keyboard.dismiss();
      // On Android the cover is its own window and copies the clock's colour as it opens, so it turns white first.
      setStatusBarStyle('light');
      setAppCovered(true);
    },
    release: releaseHeldPage,
  }));
  let latest: AppStateStatus | undefined;
  AppState.addEventListener('change', (state) => {
    latest = state;
    hideWhenLeaving(state);
    // Lifted last, so a lock that is due is drawn before the person's things could show.
    void onChange(state).finally(() => {
      if (state === 'active' && latest === 'active') setAppHidden(false);
    });
  });
}

/** The cover is for the iPhone, which tells the app before it takes its picture. */
function hideWhenLeaving(state: AppStateStatus) {
  if (Platform.OS !== 'ios') return;
  const parts = { state, hasSession: getSession() !== undefined, promptOpen: systemPromptIsOpen() };
  if (hidesFromSwitcher(parts)) setAppHidden(true);
}
