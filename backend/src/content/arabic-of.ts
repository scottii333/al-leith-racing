import { HttpException, HttpStatus } from '@nestjs/common';
import {
  TranslationError,
  type Translator,
} from '../translation/translator.js';

const ARABIC_LETTER = /\p{Script=Arabic}/u;

// The app decides by `errorCode`; the words are for people (content-api.md, section 9).
const unavailable = (errorCode: string, message: string) =>
  new HttpException(
    { statusCode: 503, error: 'Service Unavailable', message, errorCode },
    HttpStatus.SERVICE_UNAVAILABLE,
  );

/**
 * The Arabic of each English text, by the same key. Nothing is saved before this answers, and an
 * answer with no Arabic letters or too long for its box counts as a failed translation.
 */
export async function arabicOf<K extends string>(
  translator: Translator,
  english: Partial<Record<K, { text: string; max: number }>>,
): Promise<Partial<Record<K, string>>> {
  const keys = Object.keys(english) as K[];
  if (keys.length === 0) return {};
  let answers: string[];
  try {
    answers = await translator.translateToArabic(
      keys.map((key) => english[key]!.text),
    );
  } catch (error) {
    if (error instanceof TranslationError && error.code === 'not_configured')
      throw unavailable(
        'translation_not_configured',
        'Translation is not set up yet',
      );
    throw unavailable('translation_failed', 'Could not translate. Try again.');
  }
  const result: Partial<Record<K, string>> = {};
  keys.forEach((key, index) => {
    const text = answers[index]?.trim() ?? '';
    if (!ARABIC_LETTER.test(text) || text.length > english[key]!.max)
      throw unavailable(
        'translation_failed',
        'Could not translate. Try again.',
      );
    result[key] = text;
  });
  return result;
}
