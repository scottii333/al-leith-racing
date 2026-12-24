import {
  SEED_HORSES,
  SEED_TRAINERS,
  SEED_WINS,
} from '../database/content-seed/content-seed.data.js';
import { BLOCKED_WORDS } from './blocked-words.js';
import { hasBlockedWord } from './word-filter.js';

const textsIn = (value: unknown): string[] =>
  typeof value === 'string'
    ? [value]
    : value && typeof value === 'object'
      ? Object.values(value).flatMap(textsIn)
      : [];

describe('hasBlockedWord (decision 0116)', () => {
  it('finds every word on the list, alone, in capitals and inside a sentence', () => {
    for (const word of BLOCKED_WORDS)
      for (const text of [word, word.toUpperCase(), `Well, ${word}! Again.`])
        expect(hasBlockedWord(text), text).toBe(true);
  });

  it('keeps the list tidy: letters only and no word twice', () => {
    expect(new Set(BLOCKED_WORDS).size).toBe(BLOCKED_WORDS.length);
    for (const word of BLOCKED_WORDS) expect(word).toMatch(/^\p{L}+$/u);
  });

  it.each([
    ['repeated letters', 'fuuuck shiiit'],
    ['one doubled letter', 'fuuck'],
    ['accents', 'fúck'],
    ['@ for a', 'tw@t'],
    ['1 for i', 'sh1t'],
    ['0 for o', 'wh0re'],
    ['$ for s', '$hit'],
    ['two stand-ins', '@$$hole'],
    ['a number or sign touching the word', 'fuck1 you'],
    ['a mention', '@bitch'],
    ['full-width letters', 'ｆｕｃｋ'],
    ['bold look-alike letters', '𝐟𝐮𝐜𝐤'],
    ['a zero-width space', 'fu\u200Bck'],
    ['a soft hyphen', 'fu\u00ADck'],
    ['a word joiner', 'fu\u2060ck'],
    ['a new line beside it', 'Good\nshit\nday'],
    ['punctuation and emoji beside it', '(fuck)\u{1F40E}'],
    ['a hyphen', 'mother-fucker'],
  ])('sees through %s', (_name, text) => {
    expect(hasBlockedWord(text)).toBe(true);
  });

  it.each([
    ['tashkeel', 'شَرْمُوطَة'],
    ['tatweel', 'شرمـــوطة'],
    ['repeated letters', 'شرمووووطة'],
    ['a leading and', 'وشرموطة'],
    ['a leading the', 'الشرموطة'],
    ['a leading and the', 'والشرموطة'],
    ['a leading O', 'ياشرموطة'],
    ['a leading O and the', 'يالقحبة'],
    ['the last letter written the other way', 'شرموطه'],
    ['a different alef', 'كسأختك'],
    ['Persian keyboard letters', 'لوطی'],
    ['a joiner between letters', 'شرمو\u200Cطة'],
    ['joined display letters', 'ﻗﺤﺒﺔ'],
  ])('sees through %s in Arabic', (_name, text) => {
    expect(hasBlockedWord(text)).toBe(true);
  });

  it.each([
    'The mare, the filly, the colt and the stud',
    'Dick Hern, Hooker, Cocker and Fanny',
    'Scunthorpe, Sussex, Essex, Middlesex, Ascot and Penistone',
    'Niger and Nigeria',
    'He cocked his jaw, then pricked his ears',
    'Bastard strangles, spastic colic and a clitoral swab',
    'Our ass and the stable cat',
    'Worked on Devil’s Dyke this morning',
    'The yard is spic and span',
    'A chink in his armour',
    'The groom-cum-driver of Chorlton-cum-Hardy',
    'He rapped on the door of the Rappe',
    'Lee Dong-gook, Kike and the Maine Coon',
    'Twatt in Orkney, and a pakki road',
    'Dix minutes de retard, des retards',
    'The rapeseed field',
    'Class, grass, passing, assess, cockpit, shiitake',
    'Won by 10l at 5/1, 1m2f in 2:01.10 for $100,000 @ Meydan',
    '',
  ])('lets ordinary words and names pass: %s', (text) => {
    expect(hasBlockedWord(text)).toBe(false);
  });

  it.each([
    'كأس دبي العالمي والكأس الذهبية',
    'عبد الله وماهر وطاهر في القاهرة',
    'سوق العرصة في الشارقة',
    'عائلة البزاز',
    'الكس ونيك في ساسكس وإسكس وتكساس',
    'أكل الحمار والكلب التبن',
    'اللبوة والليث',
    'بلغ السيل الزبى',
    'إيرل وسكس',
    'لا وكس ولا شطط',
    'يا الكس ويالكس',
  ])('lets ordinary Arabic words and names pass: %s', (text) => {
    expect(hasBlockedWord(text)).toBe(false);
  });

  it('lets every public name, race and report of the stable pass, in both languages', () => {
    const texts = textsIn([SEED_HORSES, SEED_TRAINERS, SEED_WINS]);
    expect(texts.length).toBeGreaterThan(500);
    expect(texts.filter(hasBlockedWord)).toEqual([]);
  });

  it('answers the longest text at once, so nobody can slow the server with it', () => {
    const started = performance.now();
    const almost = ['f', 'u', 'c'].map((letter) => letter.repeat(730)).join('');
    for (const text of ['f'.repeat(2200), 'fu'.repeat(1100), almost])
      expect(hasBlockedWord(text)).toBe(false);
    // The longest thing one character can turn into, on every place of the longest text.
    expect(hasBlockedWord('ﷺ'.repeat(2200))).toBe(false);
    expect(performance.now() - started).toBeLessThan(500);
  });
});
