import Storage from 'expo-sqlite/kv-store';

/** The member's choice in Settings: follow the phone, or always English, or always Arabic. */
export type LanguageChoice = 'phone' | 'en' | 'ar';

const KEY = 'language';
let cached: LanguageChoice | undefined;

/** Anything saved that is not a known choice (an old or damaged value) means "follow the phone". */
export function parseLanguageChoice(saved: string | null): LanguageChoice {
  return saved === 'en' || saved === 'ar' ? saved : 'phone';
}

/**
 * The saved choice, read once and then kept in memory: the app restarts when the choice changes.
 * It is not private, so ordinary storage on the phone is right (not the locked secure store).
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
}
