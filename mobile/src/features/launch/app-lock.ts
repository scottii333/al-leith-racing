import { useSyncExternalStore } from 'react';

/**
 * True from the moment the app opens until Face ID or a fingerprint unlocks it, when that is
 * turned on. While true, the members' area sends people back to the unlock screen.
 */
let locked = false;
/**
 * True when the app was left for a while and then came back: the unlock screen covers the app where
 * it is, so the person keeps their place and any draft (decision 0013).
 */
let covered = false;
/**
 * True while "Use another account" signs the person out. The unlock screen stays up meanwhile, so
 * the Welcome page underneath never flashes before Sign in opens.
 */
let switching = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function changed() {
  listeners.forEach((listener) => listener());
}

/** Locking at the start sends people to the unlock screen; unlocking also lifts the cover. */
export function setAppLocked(next: boolean) {
  locked = next;
  if (!next) covered = false;
  changed();
}

export function isAppLocked(): boolean {
  return locked;
}

export function useAppLocked(): boolean {
  return useSyncExternalStore(subscribe, isAppLocked);
}

export function setAppCovered(next: boolean) {
  covered = next;
  changed();
}

export function isAppCovered(): boolean {
  return covered;
}

export function useAppCovered(): boolean {
  return useSyncExternalStore(subscribe, isAppCovered);
}

export function setSwitchingAccount(next: boolean) {
  switching = next;
  changed();
}

export function useSwitchingAccount(): boolean {
  return useSyncExternalStore(subscribe, () => switching);
}

/** The unlock screen shows for a signed-in person while locked, and on through the switch to another account. */
export function showsUnlock(parts: { hasSession: boolean; locked: boolean; switching: boolean }) {
  return parts.switching || (parts.hasSession && parts.locked);
}

/** The cover over the app shows after a long time away, and stays while the person switches account. */
export function showsCover(parts: { covered: boolean; hasSession: boolean; switching: boolean }) {
  return parts.covered && (parts.hasSession || parts.switching);
}
