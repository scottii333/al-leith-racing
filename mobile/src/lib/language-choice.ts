import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

/** The member's choice in Settings: follow the phone, or always English, or always Arabic. */
export type LanguageChoice = 'phone' | 'en' | 'ar';

const KEY = 'language';
// Set just before the app reloads to turn the layout around, so it reopens on the Language screen.
const RELOAD_KEY = 'language-reload';
// Set just before the app reloads by itself to turn the layout around, and gone once the layout fits.
const LAYOUT_RELOAD_KEY = 'layout-reload';
let cached: LanguageChoice | undefined;
const listeners = new Set<() => void>();

/** Anything saved that is not a known choice (an old or damaged value) means "follow the phone". */
export function parseLanguageChoice(saved: string | null): LanguageChoice {
  return saved === 'en' || saved === 'ar' ? saved : 'phone';
}

/**
 * The saved choice, read once and then kept in memory. It is not private, so ordinary storage on
 * the phone is right (not the locked secure store).
 */
export function getLanguageChoice(): LanguageChoice {
  if (cached === undefined) {
    try {
      cached = parseLanguageChoice(Storage.getItemSync(KEY));
    } catch {
      cached = 'phone';
    }
  }
  return cached;
}

export function saveLanguageChoice(choice: LanguageChoice): void {
  Storage.setItemSync(KEY, choice);
  cached = choice;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The saved choice, updated on screen the moment it changes (no restart needed for the words). */
export function useLanguageChoice(): LanguageChoice {
  return useSyncExternalStore(subscribe, getLanguageChoice);
}

/** A reload takes a second or two; an older note is from a reload that never happened. */
export const RELOAD_NOTE_LASTS_MS = 15_000;

/** Notes that the app is about to reload for a language change, with the time it was written. */
export function markLanguageReload(now = Date.now()): void {
  Storage.setItemSync(RELOAD_KEY, String(now));
}

/**
 * True once, right after a reload for a language change; the note is then forgotten. An old note
 * does not count, because this start skips the Face ID lock and a stale note must never do that.
 */
export function takeLanguageReload(now = Date.now()): boolean {
  try {
    const saved = Storage.getItemSync(RELOAD_KEY);
    if (saved === null) return false;
    Storage.removeItemSync(RELOAD_KEY);
    const age = now - Number(saved);
    return age >= 0 && age <= RELOAD_NOTE_LASTS_MS;
  } catch {
    return false;
  }
}

/**
 * True once, until the layout fits the language again. A phone that never takes the new direction
 * would otherwise reload the app forever; without a saved note there is no reload at all.
 */
export function mayReloadForLayout(): boolean {
  try {
    if (Storage.getItemSync(LAYOUT_RELOAD_KEY) !== null) return false;
    Storage.setItemSync(LAYOUT_RELOAD_KEY, '1');
    return true;
  } catch {
    return false;
  }
}

/** The layout fits, so the next time it does not, the app may reload once again. */
export function forgetLayoutReload(): void {
  try {
    if (Storage.getItemSync(LAYOUT_RELOAD_KEY) !== null) Storage.removeItemSync(LAYOUT_RELOAD_KEY);
  } catch {
    // The note stays, so the worst case is a layout that turns at the next start instead of now.
  }
}
