import { z } from 'zod';
import { hasHiddenCharacters } from './invisible-text.js';

// NUL and the other control characters. Hidden and direction-changing characters are checked by hasHiddenCharacters.
const ONE_LINE_BAD = /[\u0000-\u001f\u007f-\u009f]/u;
// A text with paragraphs keeps its new lines and nothing else of the control range.
const MULTILINE_BAD = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f]/u;

// With the u flag a surrogate matches only when it has no partner, which the database cannot store.
const LONE_SURROGATE = /[\ud800-\udfff]/u;

export type SafeTextOptions = { multiline?: boolean; min?: number };

// One shared rule for every free-text field: the text is normalised and trimmed first,
// then refused when it holds characters that break the database (NUL) or fake what members read.
export function safeText(max: number, options: SafeTextOptions = {}) {
  const bad = options.multiline ? MULTILINE_BAD : ONE_LINE_BAD;
  return z
    .string()
    .overwrite((text) => text.normalize('NFC').replace(/\r\n?/g, '\n').trim())
    .refine(
      (text) =>
        !LONE_SURROGATE.test(text) &&
        !bad.test(text) &&
        !hasHiddenCharacters(text),
      'Text has characters that are not allowed',
    )
    .min(options.min ?? 1)
    .max(max);
}
