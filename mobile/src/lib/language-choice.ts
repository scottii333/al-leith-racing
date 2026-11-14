import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

/** The member's choice in Settings: follow the phone, or always English, or always Arabic. */
export type LanguageChoice = 'phone' | 'en' | 'ar';

const KEY = 'language';
// Set just before the app reloads to turn the layout around, so it reopens on the Language screen.
const RELOAD_KEY = 'language-reload';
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

/** Notes that the app is about to reload for a language change. */
export function markLanguageReload(): void {
  Storage.setItemSync(RELOAD_KEY, '1');
}

/** True once, right after a reload for a language change; the note is then forgotten. */
export function takeLanguageReload(): boolean {
  try {
    const reloaded = Storage.getItemSync(RELOAD_KEY) === '1';
    if (reloaded) Storage.removeItemSync(RELOAD_KEY);
    return reloaded;
  } catch {
    return false;
  }
}
