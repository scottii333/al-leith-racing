import { z } from 'zod';
import { fullNameSchema } from '../profiles/profiles.schemas.js';

// Public words are shown to everyone, so the same plain-text rules apply to every field (decision 0063).

// Hidden characters that make text read differently from how it is stored ("Trojan source"), plus line and paragraph separators.
const HIDDEN_CHARACTERS = /[\u202A-\u202E\u2066-\u2069\u2028\u2029\uFEFF]/;
const CONTROL_ONE_LINE = /\p{Cc}/u;
const CONTROL_MULTILINE = /[^\P{Cc}\n\r\t]/u;
const HTML_TAG = /<\s*[a-z!/?]/i;
const LINK =
  /(?:https?:|ftp:|www\.|\/\/|\b[a-z0-9-]+\.(?:com|net|org|io|co|ae|uk|fr|ma)\b)/i;
const LATIN_LETTER = /[A-Za-z\u00C0-\u00FF]/;
const ARABIC_LETTER = /\p{Script=Arabic}/u;

type TextOptions = {
  max: number;
  // Reports can run over several lines; every other field is one line.
  multiline?: boolean;
};

export function plainText({ max, multiline = false }: TextOptions) {
  return z
    .string()
    .transform((text) => text.normalize('NFC').trim())
    .pipe(
      z
        .string()
        .min(1, 'Required')
        .max(max)
        .refine((text) => !HIDDEN_CHARACTERS.test(text), 'Not allowed here')
        .refine(
          (text) =>
            !(multiline ? CONTROL_MULTILINE : CONTROL_ONE_LINE).test(text),
          'Not allowed here',
        )
        .refine((text) => !HTML_TAG.test(text), 'No tags')
        .refine((text) => !LINK.test(text), 'No links'),
    );
}

// English words must hold a Latin letter, so Arabic cannot be saved in an English field by mistake.
export const englishText = (options: TextOptions) =>
  plainText(options).refine(
    (text) => LATIN_LETTER.test(text),
    'Write this in English',
  );

export const arabicText = (options: TextOptions) =>
  plainText(options).refine(
    (text) => ARABIC_LETTER.test(text),
    'Write this in Arabic',
  );

// A name is a proper noun: the shared full-name rule (letters only, no initials) plus the same hidden-character checks.
export const englishFullName = fullNameSchema.pipe(englishText({ max: 80 }));
export const arabicFullName = fullNameSchema.pipe(arabicText({ max: 80 }));

// R16: a pair is given in both languages or left out in both. The database repeats it as a check.
export const bothOrNeither =
  (en: string, ar: string) => (item: Record<string, unknown>) =>
    (item[en] === undefined) === (item[ar] === undefined);

export const BOTH_LANGUAGES = 'Give it in both languages';
