import { Translator } from '../../translation/translator.js';
import { translatedTrainer } from './trainer-translation.js';
import type { TrainerRow } from './trainers-admin.repository.js';

class Recording extends Translator {
  configured = true;
  readonly asked: string[][] = [];
  translateToArabic(text: string): Promise<string>;
  translateToArabic(texts: string[]): Promise<string[]>;
  translateToArabic(input: string | string[]): Promise<string | string[]> {
    const texts = Array.isArray(input) ? input : [input];
    this.asked.push(texts);
    return Promise.resolve(texts.map((text) => `ع${text}`));
  }
}

const stored = {
  fullName: 'Karl Burke',
  fullNameAr: 'كارل بيرك',
  bioEn: 'Trains in Yorkshire.',
  bioAr: 'يدرّب في يوركشاير.',
  photoAltEn: null,
  photoAltAr: null,
} as unknown as TrainerRow;

describe('translatedTrainer', () => {
  it('translates the name and each box that is filled when a trainer is added', async () => {
    const translator = new Recording();
    const result = await translatedTrainer(translator, {
      fullName: 'Karl Burke',
      country: 'uk',
      bioEn: 'Trains',
    });
    expect(translator.asked).toEqual([['Karl Burke', 'Trains']]);
    expect(result).toMatchObject({
      fullNameAr: 'عKarl Burke',
      bioAr: 'عTrains',
      photoAltAr: undefined,
    });
  });

  it('keeps the stored Arabic of a box that did not change, and translates only the new words', async () => {
    const translator = new Recording();
    const result = await translatedTrainer(
      translator,
      {
        fullName: 'Karl Burke',
        country: 'uk',
        bioEn: 'Trains in Newmarket.',
      },
      stored,
    );
    expect(translator.asked).toEqual([['Trains in Newmarket.']]);
    expect(result.fullNameAr).toBe('كارل بيرك');
    expect(result.bioAr).toBe('عTrains in Newmarket.');
  });

  it('does not call the translator when nothing changed', async () => {
    const translator = new Recording();
    const result = await translatedTrainer(
      translator,
      { fullName: 'Karl Burke', country: 'uk', bioEn: 'Trains in Yorkshire.' },
      stored,
    );
    expect(translator.asked).toEqual([]);
    expect(result.bioAr).toBe('يدرّب في يوركشاير.');
  });

  it('leaves a cleared box without Arabic', async () => {
    const translator = new Recording();
    const result = await translatedTrainer(
      translator,
      { fullName: 'Karl Burke', country: 'uk' },
      stored,
    );
    expect(result.bioAr).toBeUndefined();
  });
});
