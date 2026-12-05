import { useSyncExternalStore } from 'react';

/**
 * True from the moment the app opens until Face ID or a fingerprint unlocks it, when that is
 * turned on. While true, the members' area sends people back to the unlock screen.
 */
let locked = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setAppLocked(next: boolean) {
  locked = next;
  listeners.forEach((listener) => listener());
}

export function isAppLocked(): boolean {
  return locked;
}

export function useAppLocked(): boolean {
  return useSyncExternalStore(subscribe, isAppLocked);
}
