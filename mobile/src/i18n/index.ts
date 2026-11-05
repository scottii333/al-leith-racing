import { useLocales } from 'expo-localization';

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
 * Gives the words in the phone's language: Arabic for Arabic phones, English for
 * all others. It updates if the person changes the language in settings.
 */
export function useTranslation() {
  const language: Language = useLocales()[0]?.languageCode === 'ar' ? 'ar' : 'en';
  return {
    language,
    t: (key: MessageKey, values?: Record<string, string>) => translate(language, key, values),
  };
}
