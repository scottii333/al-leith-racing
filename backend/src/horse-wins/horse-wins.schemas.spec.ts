import { uaeToday } from '../common/uae-date.js';
import { horseWinSchema, listHorseWinsSchema } from './horse-wins.schemas.js';

const win = {
  raceName: 'Test race',
  racecourse: 'Meydan',
  country: 'AE',
  raceDate: '2026-12-18',
};

describe('horseWinSchema (decision 0088)', () => {
  it('accepts a win with only its four required facts, and with every detail', () => {
    expect(horseWinSchema.safeParse(win).success).toBe(true);
    expect(
      horseWinSchema.safeParse({
        ...win,
        level: 'G2',
        jockey: 'Test jockey',
        metres: 1600,
        winningTime: '1:36.20',
        margin: '2 lengths',
        odds: '5/1',
        fieldSize: 12,
        surface: 'turf',
        prize: 'AED 100,000',
        report: 'Led all the way.',
      }).success,
    ).toBe(true);
  });

  it('trims the words and treats null as "not set"', () => {
    const parsed = horseWinSchema.parse({
      ...win,
      raceName: '  Test race ',
      jockey: null,
      report: '  Won well. ',
    });
    expect(parsed).toMatchObject({
      raceName: 'Test race',
      jockey: null,
      report: 'Won well.',
    });
  });

  it('refuses NUL, control and text-direction characters, and keeps new lines only in the report', () => {
    for (const change of [
      { raceName: 'Test\u0000race' },
      { racecourse: 'Mey\u202edan' },
      { jockey: 'Test\u0007jockey' },
      { margin: '2\nlengths' },
      { report: 'Led\u0000all the way.' },
      { report: 'Led all\u2067the way.' },
    ]) {
      expect(horseWinSchema.safeParse({ ...win, ...change }).success).toBe(
        false,
      );
    }
    expect(
      horseWinSchema.parse({ ...win, report: 'Led.\nWon well.' }).report,
    ).toBe('Led.\nWon well.');
  });

  it('refuses a missing required fact, blank text and words over their limit', () => {
    for (const change of [
      { raceName: undefined },
      { racecourse: '   ' },
      { country: undefined },
      { raceDate: undefined },
      { raceName: 'x'.repeat(121) },
      { racecourse: 'x'.repeat(81) },
      { jockey: 'x'.repeat(81) },
      { margin: 'x'.repeat(41) },
      { prize: 'x'.repeat(41) },
      { report: 'x'.repeat(2001) },
      { report: '   ' },
    ])
      expect(horseWinSchema.safeParse({ ...win, ...change }).success).toBe(
        false,
      );
  });

  it('refuses a country, level or surface outside its list', () => {
    for (const change of [
      { country: 'uae' },
      { country: 'DE' },
      { level: 'Group 2' },
      { surface: 'sand' },
    ])
      expect(horseWinSchema.safeParse({ ...win, ...change }).success).toBe(
        false,
      );
  });

  it('refuses a future date, a date before 1900, and a bad time, odds, distance or field', () => {
    for (const change of [
      { raceDate: '2999-01-01' },
      { raceDate: '1899-12-31' },
      { raceDate: '18/12/2026' },
      { winningTime: '1:72.00' },
      { odds: '5-1' },
      { odds: '5/' },
      { metres: 799 },
      { metres: 7201 },
      { metres: 1600.5 },
      { fieldSize: 1 },
      { fieldSize: 41 },
    ])
      expect(horseWinSchema.safeParse({ ...win, ...change }).success).toBe(
        false,
      );
  });

  it("accepts today's date in the UAE, the last day allowed", () => {
    expect(
      horseWinSchema.safeParse({ ...win, raceDate: uaeToday() }).success,
    ).toBe(true);
  });
});

describe('listHorseWinsSchema', () => {
  it('takes a page size and a cursor made of a date and an id', () => {
    expect(listHorseWinsSchema.parse({}).limit).toBe(20);
    expect(
      listHorseWinsSchema.safeParse({
        limit: '5',
        after: '2026-12-18_01938a52-7c00-7000-8000-000000000001',
      }).success,
    ).toBe(true);
    expect(listHorseWinsSchema.safeParse({ after: 'nope' }).success).toBe(
      false,
    );
    expect(listHorseWinsSchema.safeParse({ limit: '51' }).success).toBe(false);
  });
});
