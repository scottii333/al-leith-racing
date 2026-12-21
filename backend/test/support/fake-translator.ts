import {
  TranslationError,
  Translator,
} from '../../src/translation/translator.js';

// Stands in for OpenAI: every Latin letter becomes an Arabic one, so length and order are kept and nothing leaves the computer.
export class FakeTranslator extends Translator {
  configured = true;
  readonly calls: string[][] = [];
  failWith?: 'not_configured' | 'timeout';

  translateToArabic(text: string): Promise<string>;
  translateToArabic(texts: string[]): Promise<string[]>;
  translateToArabic(input: string | string[]): Promise<string | string[]> {
    const texts = Array.isArray(input) ? input : [input];
    this.calls.push(texts);
    if (this.failWith)
      return Promise.reject(new TranslationError(this.failWith));
    const made = texts.map((text) => text.replace(/[A-Za-z]/g, 'ب'));
    return Promise.resolve(Array.isArray(input) ? made : made[0]!);
  }
}
