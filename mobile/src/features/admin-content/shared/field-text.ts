export type FieldLanguage = 'en' | 'ar';

/** How many letters a box holds, counted as a person counts them: an emoji or a letter with its mark is one. */
export function countLetters(value: string): number {
  return Array.from(new Intl.Segmenter().segment(value)).length;
}

/** The way each language's box types: English runs from the left, Arabic from the right, whatever the screen's language. */
export const DIRECTION_OF: Record<FieldLanguage, 'ltr' | 'rtl'> = { en: 'ltr', ar: 'rtl' };
