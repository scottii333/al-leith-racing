import {
  arabicFullName,
  arabicText,
  bothOrNeither,
  englishFullName,
  englishText,
} from './content-rules.js';

const english = englishText({ max: 50 });
const arabic = arabicText({ max: 50 });

describe('englishText and arabicText', () => {
  it('trim, join accents and keep good text', () => {
    expect(english.parse('  Dubai Cup  ')).toBe('Dubai Cup');
    expect(arabic.parse(' كأس دبي ')).toBe('كأس دبي');
    expect(english.parse('Cafe\u0301')).toBe('Caf\u00E9');
  });

  it('refuse empty, blank and too long text', () => {
    expect(english.safeParse('').success).toBe(false);
    expect(english.safeParse('   ').success).toBe(false);
    expect(english.safeParse('a'.repeat(51)).success).toBe(false);
    expect(english.safeParse('a'.repeat(50)).success).toBe(true);
  });

  it('refuse the wrong alphabet', () => {
    expect(english.safeParse('كأس دبي').success).toBe(false);
    expect(arabic.safeParse('Dubai Cup').success).toBe(false);
    expect(english.safeParse('12.5').success).toBe(false);
  });

  it('refuse direction-changing and other hidden characters', () => {
    for (const hidden of [
      '\u202E',
      '\u202A',
      '\u2066',
      '\u2069',
      '\u2028',
      '\uFEFF',
      '\u200B',
      '\u2060',
      '\u00AD',
      '\u200E',
      '\u061C',
      '\uFE01',
    ]) {
      expect(english.safeParse(`Cup${hidden}x`).success, hidden).toBe(false);
    }
  });

  it('refuse control characters and line breaks in a one-line field', () => {
    for (const bad of ['a\u0000b', 'a\u0007b', 'a\u001Bb', 'a\nb', 'a\tb']) {
      expect(english.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('allow line breaks in a multi-line field but still no other control character', () => {
    const report = englishText({ max: 100, multiline: true });
    expect(report.parse('First line\nSecond line')).toBe(
      'First line\nSecond line',
    );
    expect(report.safeParse('a\u0000b').success).toBe(false);
  });

  it('keep the Arabic joiners that real words use', () => {
    expect(arabic.safeParse('مي\u200Cدان').success).toBe(true);
    expect(arabic.safeParse('كأس\u200F دبي').success).toBe(true);
  });

  it('refuse tags and links', () => {
    for (const bad of [
      '<b>Cup</b>',
      'Cup <script>x</script>',
      '< img src=x>',
      'See https://example.com',
      'visit www.example.org',
      'go to example.com now',
      '//evil',
    ]) {
      expect(english.safeParse(bad).success, bad).toBe(false);
    }
    expect(arabic.safeParse('كأس <b>دبي</b>').success).toBe(false);
  });

  it('allow plain words that only look like markup or links', () => {
    expect(english.safeParse('Won by 2 lengths < 3 horses').success).toBe(true);
    expect(english.safeParse("King's Stand Stakes").success).toBe(true);
    expect(english.safeParse('Group 1 (G1) win, 1:12.90').success).toBe(true);
  });
});

describe('full names', () => {
  it('follow the shared full-name rule', () => {
    expect(englishFullName.parse('  Karl   Burke ')).toBe('Karl Burke');
    expect(arabicFullName.parse('كارل بيرك')).toBe('كارل بيرك');
    expect(englishFullName.safeParse('K Burke').success).toBe(false);
    expect(englishFullName.safeParse('Karl <b>').success).toBe(false);
    expect(englishFullName.safeParse('كارل بيرك').success).toBe(false);
    expect(arabicFullName.safeParse('Karl Burke').success).toBe(false);
  });
});

describe('hidden characters in names', () => {
  it('are refused so two names cannot look the same', () => {
    expect(englishFullName.safeParse('Karl\u200B Burke').success).toBe(false);
    expect(englishFullName.safeParse('Karl\u3164 Burke').success).toBe(false);
    expect(arabicFullName.safeParse('كارل\u2060 بيرك').success).toBe(false);
  });

  it('keep real Arabic names', () => {
    expect(arabicFullName.safeParse('عبد الله الليث').success).toBe(true);
  });
});

describe('bothOrNeither', () => {
  const check = bothOrNeither('en', 'ar');
  it('accepts both or neither and refuses one', () => {
    expect(check({})).toBe(true);
    expect(check({ en: 'a', ar: 'ب' })).toBe(true);
    expect(check({ en: 'a' })).toBe(false);
    expect(check({ ar: 'ب' })).toBe(false);
  });
});
