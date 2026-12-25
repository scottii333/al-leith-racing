import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

const KEY = 'visitor-seen-wins';
let cached: readonly string[] | undefined | null = null;
const listeners = new Set<() => void>();

/** The saved slugs, or nothing when none were saved or the value is damaged (as on a fresh install). */
export function parseSeenWins(saved: string | null): readonly string[] | undefined {
  if (saved === null) return undefined;
  try {
    const list: unknown = JSON.parse(saved);
    return Array.isArray(list) && list.every((slug) => typeof slug === 'string') ? list : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The wins this phone's visitor has already seen on the bell page, read once and then kept in
 * memory. Wins are public and nothing is sent to our server, so ordinary storage is right.
 */
export function getSeenWins(): readonly string[] | undefined {
  if (cached === null) {
    try {
      cached = parseSeenWins(Storage.getItemSync(KEY));
    } catch {
      cached = undefined;
    }
  }
  return cached;
}

export function saveSeenWins(slugs: readonly string[]): void {
  cached = slugs;
  try {
    Storage.setItemSync(KEY, JSON.stringify(slugs));
  } catch {
    // Not saved means the number may come back next start, which is better than a crash.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The seen wins, updated on screen the moment the bell page marks them seen. */
export function useSeenWins(): readonly string[] | undefined {
  return useSyncExternalStore(subscribe, getSeenWins);
}
