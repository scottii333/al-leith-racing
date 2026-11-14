import { useLocales } from 'expo-localization';

import { type LanguageChoice, useLanguageChoice } from '@/lib/language-choice';
import arMessages from '@/messages/ar.json';
import enMessages from '@/messages/en.json';

type Messages = typeof enMessages;

/** The name of every word, such as "signIn.email.label". */
type Paths<T> = {
  [K in keyof T & string]: T[K] extends string ? K : `${K}.${Paths<T[K]>}`;
}[keyof T & string];

export type MessageKey = Paths<Messages>;
export type Language = 'en' | 'ar';

// If a word is added to English but not to Arabic, the code check fails, so a
// blank is never shown.
const catalogs: Record<Language, Messages> = { en: enMessages, ar: arMessages };

function find(catalog: unknown, key: string): string | undefined {
  let node: unknown = catalog;
  for (const part of key.split('.')) {
    if (typeof node !== 'object' || node === null) return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === 'string' ? node : undefined;
}

/** Fills in names such as {horse} inside a sentence. A name that is not given stays as it is. */
function fill(text: string, values: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => values[name] ?? whole);
}

export function translate(
  language: Language,
  key: MessageKey,
  values: Record<string, string> = {},
): string {
  return fill(find(catalogs[language], key) ?? find(catalogs.en, key) ?? key, values);
}

/**
 * A word that only some items have (for example a race's distance). Gives nothing when it is
 * missing, so the screen can leave the line out instead of showing the key.
 */
export function translateIfPresent(language: Language, key: string): string | undefined {
  return find(catalogs[language], key) ?? find(catalogs.en, key);
}

/** The language to show: the member's choice in Settings, or else the phone's (Arabic or English). */
export function resolveLanguage(
  choice: LanguageChoice,
  phoneLanguage: string | null | undefined,
): Language {
  if (choice !== 'phone') return choice;
  return phoneLanguage === 'ar' ? 'ar' : 'en';
}

/**
 * Gives the words in the chosen language, or the phone's: Arabic for Arabic phones, English for
 * all others. It updates if the person changes the language in settings.
 */
export function useTranslation() {
  const language = resolveLanguage(useLanguageChoice(), useLocales()[0]?.languageCode);
  return {
    language,
    t: (key: MessageKey, values?: Record<string, string>) => translate(language, key, values),
    tIfPresent: (key: string) => translateIfPresent(language, key),
  };
}
