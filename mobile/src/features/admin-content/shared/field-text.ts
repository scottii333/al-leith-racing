export type FieldLanguage = 'en' | 'ar';

/** A letter with its marks, a joined emoji or a flag: the fallback when the phone has no Intl.Segmenter. */
const PERSON_LETTER = /[\u{1F1E6}-\u{1F1FF}]{2}|\P{M}\p{M}*(?:\u200D\P{M}\p{M}*)*/gu;

/** Counts without Intl.Segmenter, which the phone's JavaScript engine (Hermes) does not have. */
export function countLettersByPattern(value: string): number {
  return (value.match(PERSON_LETTER) ?? []).length;
}

/** How many letters a box holds, counted as a person counts them: an emoji or a letter with its mark is one. */
export function countLetters(value: string): number {
  if (typeof Intl.Segmenter === 'function') {
    return Array.from(new Intl.Segmenter().segment(value)).length;
  }
  return countLettersByPattern(value);
}

/** The way each language's box types: English runs from the left, Arabic from the right, whatever the screen's language. */
export const DIRECTION_OF: Record<FieldLanguage, 'ltr' | 'rtl'> = { en: 'ltr', ar: 'rtl' };
