import { useSyncExternalStore } from 'react';

let active = 0;
const listeners = new Set<() => void>();

function changeBy(step: 1 | -1) {
  active += step;
  listeners.forEach((listener) => listener());
}

/** Marks one pull-down as started; call the result when it ends. Two at once keep the pill up until both end. */
export function startRefreshing(): () => void {
  changeBy(1);
  let ended = false;
  return () => {
    if (ended) return;
    ended = true;
    changeBy(-1);
  };
}

export function isRefreshing(): boolean {
  return active > 0;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** True while any page is asking our server again after a pull-down. */
export function useRefreshing(): boolean {
  return useSyncExternalStore(subscribe, isRefreshing);
}
