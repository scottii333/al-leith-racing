import { useSyncExternalStore } from 'react';

import type { TeamKey } from '@/lib/data/team';

/** How many recently chosen trainers show as quick chips, so the row never lists every trainer. */
export const RECENT_LIMIT = 3;

/** Ticks or unticks one trainer. */
export function toggleTrainer(chosen: readonly TeamKey[], key: TeamKey): TeamKey[] {
  return chosen.includes(key) ? chosen.filter((item) => item !== key) : [...chosen, key];
}

/** How the "All trainers" box looks: ticked, a dash when only some are ticked, or empty. */
export type AllState = 'all' | 'some' | 'none';

export function allState(chosen: readonly TeamKey[], total: number): AllState {
  if (chosen.length === 0) return 'none';
  return chosen.length >= total ? 'all' : 'some';
}

/**
 * What Apply keeps. Ticking every trainer, or none, both mean "every trainer", which is saved as
 * an empty choice so a trainer added later is not left out.
 */
export function appliedTrainers(chosen: readonly TeamKey[], total: number): TeamKey[] {
  return chosen.length >= total ? [] : [...chosen];
}

/** The newest picks first, each once, at most `RECENT_LIMIT`. */
export function withRecent(recent: readonly TeamKey[], picked: readonly TeamKey[]): TeamKey[] {
  const merged = [...picked, ...recent.filter((key) => !picked.includes(key))];
  return merged.slice(0, RECENT_LIMIT);
}

/** One letter of an A to Z list and the items under it. */
export type LetterSection<T> = { letter: string; items: T[] };

/** Sorts by name in the reading language and groups under each first letter. */
export function byLetter<T>(
  items: readonly T[],
  nameOf: (item: T) => string,
  language: string,
): LetterSection<T>[] {
  const sorted = [...items].sort((a, b) => nameOf(a).localeCompare(nameOf(b), language));
  const sections: LetterSection<T>[] = [];
  for (const item of sorted) {
    const letter = nameOf(item).charAt(0).toLocaleUpperCase(language);
    const last = sections[sections.length - 1];
    if (last?.letter === letter) last.items.push(item);
    else sections.push({ letter, items: [item] });
  }
  return sections;
}

// The trainers chosen most recently, on any of Updates, Races or Horses. Kept while the app is open.
let recent: readonly TeamKey[] = [];
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Remembers trainers someone just chose, for the quick chips. */
export function rememberTrainers(picked: readonly TeamKey[]) {
  if (picked.length === 0) return;
  recent = withRecent(recent, picked);
  listeners.forEach((listener) => listener());
}

export function getRecentTrainers(): readonly TeamKey[] {
  return recent;
}

/** The recently chosen trainers, newest first, updated on screen. */
export function useRecentTrainers(): readonly TeamKey[] {
  return useSyncExternalStore(subscribe, getRecentTrainers);
}

/** For tests only. */
export function resetRecentTrainers() {
  recent = [];
}
