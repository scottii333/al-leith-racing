import { safeText } from './safe-text.js';

describe('safeText', () => {
  it('trims and normalises to one composed form', () => {
    expect(safeText(20).parse('  e\u0301toile  ')).toBe('\u00e9toile');
    expect(safeText(20, { multiline: true }).parse('a\r\nb')).toBe('a\nb');
  });

  it('refuses NUL, control characters and bidi overrides', () => {
    for (const bad of [
      'a\u0000b',
      'a\u0007b',
      'a\u0085b',
      'a\u202eb',
      'a\u2066b',
      'a\u2028b',
      'a\ud800b',
    ]) {
      expect(safeText(20).safeParse(bad).success).toBe(false);
      expect(safeText(20, { multiline: true }).safeParse(bad).success).toBe(
        false,
      );
    }
  });

  it('refuses hidden characters that make two texts look the same', () => {
    for (const bad of ['a\u200bb', 'a\u2060b', 'a\ufeffb', 'a\u00adb']) {
      expect(safeText(20).safeParse(bad).success).toBe(false);
      expect(safeText(20, { multiline: true }).safeParse(bad).success).toBe(
        false,
      );
    }
  });

  it('keeps the joiners real Arabic and emoji need', () => {
    expect(safeText(20).parse('\u0645\u064a\u200c\u062f\u0627\u0646')).toBe(
      '\u0645\u064a\u200c\u062f\u0627\u0646',
    );
    expect(safeText(20).parse('\u2764\ufe0f')).toBe('\u2764\ufe0f');
  });

  it('keeps new lines only where the field is multiline', () => {
    expect(safeText(20).safeParse('a\nb').success).toBe(false);
    expect(safeText(20, { multiline: true }).parse('a\nb')).toBe('a\nb');
    expect(safeText(20).safeParse('a\tb').success).toBe(false);
    expect(safeText(20, { multiline: true }).safeParse('a\tb').success).toBe(
      false,
    );
  });

  it('keeps ordinary text, emoji and Arabic', () => {
    expect(
      safeText(20).parse('Star \u2728 \u0627\u0644\u0644\u064a\u062b'),
    ).toBe('Star \u2728 \u0627\u0644\u0644\u064a\u062b');
  });

  it('checks the length after trimming, and blank text is refused', () => {
    expect(safeText(3).parse('  abc ')).toBe('abc');
    expect(safeText(3).safeParse('abcd').success).toBe(false);
    expect(safeText(3).safeParse('   ').success).toBe(false);
    expect(safeText(3, { min: 0 }).parse('  ')).toBe('');
  });
});
