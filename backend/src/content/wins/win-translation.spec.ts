import {
  MAX_TEXT_CHARS,
  MAX_TEXTS,
  MAX_TOTAL_CHARS,
} from '../../translation/openai-translator.js';
import { Translator } from '../../translation/translator.js';
import type { WinRow } from './content-wins.repository.js';
import type { WinBody } from './content-wins.schemas.js';
import { WIN_PAIRS, translatedWin } from './win-translation.js';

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

const english: WinBody = {
  horseId: 'h',
  trainerIds: [],
  otherTrainerEn: null,
  raceDate: '2026-11-20',
  country: 'uae',
  grade: null,
  surface: null,
  goingEn: null,
  winningTime: null,
  odds: null,
  raceNameEn: 'Azizi Riviera',
  racecourseEn: 'Meydan',
  categoryEn: 'Maiden',
  distanceEn: null,
  jockeyEn: null,
  marginEn: null,
  fieldSize: null,
  prizeAed: null,
  reportEn: 'Won.\n\nEasily.',
  photoAltEn: null,
  photoFocusX: null,
  newsPhotoAltEn: null,
};

const stored = {
  raceNameEn: 'Azizi Riviera',
  raceNameAr: 'عزيزي ريفييرا',
  racecourseEn: 'Meydan',
  racecourseAr: 'ميدان',
  categoryEn: 'Maiden',
  categoryAr: 'مبتدئين',
  reportEn: 'Won.\n\nEasily.',
  reportAr: 'فاز.\n\nبسهولة.',
  jockeyEn: null,
  jockeyAr: null,
} as unknown as WinRow;

describe('translatedWin', () => {
  it('translates only the filled boxes, in one call, and leaves the empty ones null', async () => {
    const translator = new Recording();
    const result = await translatedWin(translator, english);
    expect(translator.asked).toEqual([
      ['Azizi Riviera', 'Meydan', 'Maiden', 'Won.\n\nEasily.'],
    ]);
    expect(result).toMatchObject({
      raceNameAr: 'عAzizi Riviera',
      reportAr: 'عWon.\n\nEasily.',
      jockeyAr: null,
      photoAltAr: null,
    });
  });

  it('keeps the stored Arabic of an unchanged box and translates only the changed one', async () => {
    const translator = new Recording();
    const result = await translatedWin(
      translator,
      { ...english, jockeyEn: 'Daniel Tudhope', categoryEn: 'Group 3' },
      stored,
    );
    expect(translator.asked).toEqual([['Group 3', 'Daniel Tudhope']]);
    expect(result.raceNameAr).toBe('عزيزي ريفييرا');
    expect(result.reportAr).toBe('فاز.\n\nبسهولة.');
    expect(result.categoryAr).toBe('عGroup 3');
  });

  it('does not call the translator when nothing changed', async () => {
    const translator = new Recording();
    const result = await translatedWin(translator, english, stored);
    expect(translator.asked).toEqual([]);
    expect(result.racecourseAr).toBe('ميدان');
  });

  it('clears the Arabic of a box that was cleared', async () => {
    const translator = new Recording();
    const result = await translatedWin(
      translator,
      { ...english, reportEn: null },
      stored,
    );
    expect(result.reportAr).toBeNull();
  });

  it('can never ask for more than the translator takes in one call', () => {
    const total = WIN_PAIRS.reduce((sum, { max }) => sum + max, 0);
    expect(WIN_PAIRS.length).toBeLessThanOrEqual(MAX_TEXTS);
    expect(Math.max(...WIN_PAIRS.map(({ max }) => max))).toBeLessThanOrEqual(
      MAX_TEXT_CHARS,
    );
    expect(total).toBeLessThanOrEqual(MAX_TOTAL_CHARS);
  });
});
