import { HttpException } from '@nestjs/common';
import { TranslationError, Translator } from '../translation/translator.js';
import { arabicOf } from './arabic-of.js';

class Stub extends Translator {
  configured = true;
  constructor(private readonly answer: () => Promise<string[]>) {
    super();
  }
  translateToArabic(text: string): Promise<string>;
  translateToArabic(texts: string[]): Promise<string[]>;
  translateToArabic(): Promise<string | string[]> {
    return this.answer();
  }
}

const body = (error: unknown) => (error as HttpException).getResponse();

describe('arabicOf', () => {
  it('gives each English text its Arabic, by the same key', async () => {
    const translator = new Stub(() => Promise.resolve(['كارل', 'يدرّب']));
    await expect(
      arabicOf(translator, {
        name: { text: 'Karl', max: 80 },
        bio: { text: 'Trains', max: 240 },
      }),
    ).resolves.toEqual({ name: 'كارل', bio: 'يدرّب' });
  });

  it('asks for nothing when there is nothing to translate', async () => {
    const translator = new Stub(() => Promise.reject(new Error('called')));
    await expect(arabicOf(translator, {})).resolves.toEqual({});
  });

  it('says plainly when translation is not set up', async () => {
    const translator = new Stub(() =>
      Promise.reject(new TranslationError('not_configured')),
    );
    const error = await arabicOf(translator, {
      name: { text: 'Karl', max: 80 },
    }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(HttpException);
    expect(body(error)).toMatchObject({
      statusCode: 503,
      errorCode: 'translation_not_configured',
    });
  });

  it('says translation failed for any other fault, without the provider’s words', async () => {
    const translator = new Stub(() =>
      Promise.reject(new TranslationError('timeout')),
    );
    const error = await arabicOf(translator, {
      name: { text: 'Karl', max: 80 },
    }).catch((e: unknown) => e);
    expect(body(error)).toMatchObject({ errorCode: 'translation_failed' });
  });

  it('refuses an answer with no Arabic letters or longer than its box', async () => {
    for (const answer of ['Karl', 'ب'.repeat(81), '   ']) {
      const translator = new Stub(() => Promise.resolve([answer]));
      const error = await arabicOf(translator, {
        name: { text: 'Karl', max: 80 },
      }).catch((e: unknown) => e);
      expect(body(error)).toMatchObject({ errorCode: 'translation_failed' });
    }
  });
});
