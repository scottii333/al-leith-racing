import { hasHiddenCharacters } from './invisible-text.js';

describe('hasHiddenCharacters', () => {
  it.each([
    ['zero-width space', 'Al\u200BLeith'],
    ['word joiner', 'Al\u2060Leith'],
    ['byte order mark', 'Al\uFEFFLeith'],
    ['soft hyphen', 'Al\u00ADLeith'],
    ['invisible times', 'Al\u2062Leith'],
    ['combining grapheme joiner', 'Al\u034FLeith'],
    ['Hangul filler', 'Al\u3164Leith'],
    ['braille blank', 'Al\u2800Leith'],
    ['bidi override', 'Al\u202ELeith'],
    ['bidi isolate', 'Al\u2066Leith'],
    ['line separator', 'Al\u2028Leith'],
    ['plain variation selector', 'Al\uFE01Leith'],
    ['ideographic variation selector', 'Al\u{E0100}Leith'],
    ['hidden tag letters', 'Al\u{E0041}Leith'],
  ])('refuses %s', (_name, text) => {
    expect(hasHiddenCharacters(text)).toBe(true);
  });

  it('refuses joiners and direction marks inside plain Latin text', () => {
    for (const mark of ['\u200C', '\u200D', '\u200E', '\u200F', '\u061C'])
      expect(hasHiddenCharacters(`Al${mark}Leith`), mark).toBe(true);
  });

  it('refuses a joiner at the edge of Arabic text, where it does nothing', () => {
    expect(hasHiddenCharacters('\u200Cمیدان')).toBe(true);
    expect(hasHiddenCharacters('میدان\u200C')).toBe(true);
    expect(hasHiddenCharacters('م\u200Cx')).toBe(true);
  });

  it('keeps real Arabic and Persian words and names', () => {
    for (const text of [
      'الليث للسباق',
      'محمد بن راشد آل مكتوم',
      'كأس دبي العالمي',
      'عبد الله',
      'مِيدَان',
      'می\u200Cخواهم',
      'مي\u200Cدان',
      'مِي\u0651\u200Cدان',
      'مثال\u200D\u200Dمثال'.replace('\u200D\u200D', '\u200D'),
    ])
      expect(hasHiddenCharacters(text), text).toBe(false);
  });

  it('keeps a direction mark when Arabic is mixed with Latin writing', () => {
    expect(hasHiddenCharacters('كأس\u200F دبي (Dubai Cup)\u200F')).toBe(false);
    expect(hasHiddenCharacters('Dubai Cup \u200Eكأس\u061C 2026')).toBe(false);
  });

  it('keeps ordinary emoji, including joined and selected forms', () => {
    for (const text of [
      'Great win \u2728',
      '\u2764\uFE0F',
      '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}',
      '\u{1F3F3}\uFE0F\u200D\u{1F308}',
      '\u{1F44D}\u{1F3FD}',
      '1\uFE0F\u20E3',
      '\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}',
    ])
      expect(hasHiddenCharacters(text), text).toBe(false);
  });

  it('refuses a joiner or selector that holds no emoji together', () => {
    expect(hasHiddenCharacters('a\u200D\u{1F468}')).toBe(true);
    expect(hasHiddenCharacters('\u{1F468}\u200Da')).toBe(true);
    expect(hasHiddenCharacters('a\uFE0F')).toBe(true);
    expect(hasHiddenCharacters('\u{1F3F4}\u{E0067}')).toBe(true);
  });
});
