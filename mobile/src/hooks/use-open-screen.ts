import { type Href, useRouter } from 'expo-router';
import { useMemo } from 'react';

/** How long other opens are ignored after a screen opens: longer than a double tap, shorter than a real next tap. */
export const OPEN_LOCK_MS = 600;

/** True when the lock from the last open has run out, or the clock went back so the lock cannot be trusted. */
export function mayOpen(
  now: number,
  lockedUntil: number,
  windowMs: number = OPEN_LOCK_MS,
): boolean {
  return now >= lockedUntil || now < lockedUntil - windowMs;
}

/** A lock for opening screens. The clock is passed in so the tests can move time. */
export function createOpenLock(clock: () => number, windowMs: number = OPEN_LOCK_MS) {
  let lockedUntil = 0;
  return (): boolean => {
    const now = clock();
    if (!mayOpen(now, lockedUntil, windowMs)) return false;
    lockedUntil = now + windowMs;
    return true;
  };
}

type OpenOptions = {
  /** Closes the sheet the tap came from first, so Back returns to the page under it. */
  closeSheet?: boolean;
  /** For a page that already sits in the app (a tab, or "See all"): go to it instead of stacking another copy. */
  navigate?: boolean;
};

type Navigator = {
  push: (href: Href) => void;
  navigate: (href: Href) => void;
  back: () => void;
};

/** Opens a screen only when the lock lets it; an ignored tap does nothing at all, not even close a sheet. */
export function createOpener(claim: () => boolean, navigator: Navigator) {
  return (href: Href, options?: OpenOptions) => {
    if (!claim()) return;
    if (options?.closeSheet) navigator.back();
    if (options?.navigate) navigator.navigate(href);
    else navigator.push(href);
  };
}

// One lock for the whole app, so a second tap anywhere cannot open another screen on top. The steady
// clock is used because the wall clock can jump back when the phone's time is changed.
const claimOpen = createOpenLock(() => performance.now());

/** An opener on the app-wide lock, shared with `guardLinkPress`. */
export function appOpener(navigator: Navigator) {
  return createOpener(claimOpen, navigator);
}

/**
 * Opens a screen, unless another one opened a moment ago. Without it a quick double tap opens the
 * same page twice, and Back has to be pressed twice.
 */
export function useOpenScreen() {
  const router = useRouter();
  return useMemo(() => appOpener(router), [router]);
}

/** Takes the app-wide open lock for a tap that opens a page in another way: a replace, a switch of tab, a website page. */
export function claimAppOpen(): boolean {
  return claimOpen();
}

/** The same guard for a `<Link>`: given as its `onPress`, it stops the Link while the lock holds. */
export function guardLinkPress(event: { preventDefault: () => void }): void {
  if (!claimOpen()) event.preventDefault();
}
