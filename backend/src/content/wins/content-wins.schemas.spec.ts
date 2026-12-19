import { createWinSchema, updateWinSchema } from './content-wins.schemas.js';

const ID = '0193a1f2-7d00-7000-8000-00000000a003';
const win = {
  horseId: ID,
  raceDate: '2026-11-20',
  country: 'uae',
  raceNameEn: 'Azizi Riviera',
  raceNameAr: 'عزيزي ريفييرا',
  racecourseEn: 'Meydan',
  racecourseAr: 'ميدان',
  categoryEn: 'Maiden race · UAE',
  categoryAr: 'سباق للمبتدئين · الإمارات',
  reportEn: 'Won on his first start.',
  reportAr: 'فاز في أول مشاركة له.',
};
const create = (change: Record<string, unknown> = {}) =>
  createWinSchema.safeParse({ ...win, ...change });

describe('createWinSchema (R15, R16, contract section 6)', () => {
  it('accepts a whole win, with every empty box left out or null', () => {
    const parsed = create({ grade: null, odds: undefined });
    expect(parsed.success).toBe(true);
    expect(parsed.data).toMatchObject({
      grade: null,
      odds: null,
      trainerIds: [],
      fieldSize: null,
    });
  });

  it('accepts times and odds as racing writes them', () => {
    for (const winningTime of ['1:12.90', '1:26.2', '55.08'])
      expect(create({ winningTime }).success).toBe(true);
    for (const odds of ['12/1', '11/10 favourite', '5/1'])
      expect(create({ odds }).success).toBe(true);
  });

  it('keeps a Latin name inside an Arabic box, since some real names are written so', () => {
    expect(create({ raceNameAr: 'Azizi Riviera' }).success).toBe(true);
  });

  it('refuses a future date, a date before 2000, a bad time and a made-up country', () => {
    for (const change of [
      { raceDate: '2999-01-01' },
      { raceDate: '1999-12-31' },
      { raceDate: '2026-02-30' },
      { winningTime: '1:72.00' },
      { country: 'spain' },
    ])
      expect(create(change).success, JSON.stringify(change)).toBe(false);
  });

  it('refuses words in one language only (R16)', () => {
    for (const change of [
      { jockeyEn: 'Daniel Tudhope' },
      { distanceAr: '1400 متر' },
      { marginEn: 'A neck' },
      { goingAr: 'جيد' },
      { photoAltEn: 'The horse after the line' },
      { newsPhotoAltAr: 'صورة' },
      { reportAr: null },
    ])
      expect(create(change).success, JSON.stringify(change)).toBe(false);
  });

  it('needs the report of a new win in both languages', () => {
    expect(create({ reportEn: null, reportAr: null }).success).toBe(false);
  });

  it('refuses text that is too long, blank, marked up, hidden or in the wrong script', () => {
    for (const change of [
      { raceNameEn: 'x'.repeat(121) },
      { racecourseEn: '   ' },
      { raceNameEn: '<b>Azizi</b>' },
      { raceNameEn: 'Azizi\u202eRiviera' },
      { raceNameEn: 'Azizi\u0000Riviera' },
      { raceNameEn: 'عزيزي' },
      { reportEn: 'one\n\n\ntwo' },
      { reportEn: 'one\u0007two' },
      { odds: 'x'.repeat(21) },
      { odds: '12/1 <b>' },
      { odds: '' },
    ])
      expect(create(change).success, JSON.stringify(change)).toBe(false);
  });

  it('allows paragraphs in a report', () => {
    expect(create({ reportEn: 'First.\n\nSecond.' }).success).toBe(true);
  });

  it('keeps the numbers inside their limits', () => {
    for (const change of [
      { fieldSize: 1 },
      { fieldSize: 41 },
      { fieldSize: 12.5 },
      { prizeAed: -1 },
      { prizeAed: 2_000_000_001 },
      { photoFocusX: 101 },
    ])
      expect(create(change).success, JSON.stringify(change)).toBe(false);
    expect(
      create({ fieldSize: 16, prizeAed: 2_000_000_000, photoFocusX: 0 })
        .success,
    ).toBe(true);
  });

  it('allows five team trainers at most, each once, and not together with another trainer', () => {
    const ids = Array.from(
      { length: 6 },
      (_, i) => `0193a1f2-6c1e-7a3b-8d11-2f6b7c9e0a4${i}`,
    );
    expect(create({ trainerIds: ids.slice(0, 5) }).success).toBe(true);
    expect(create({ trainerIds: ids }).success).toBe(false);
    expect(create({ trainerIds: [ids[0], ids[0]] }).success).toBe(false);
    const other = {
      otherTrainerEn: 'Peter Crate',
      otherTrainerAr: 'بيتر كريت',
    };
    expect(create(other).success).toBe(true);
    expect(create({ ...other, trainerIds: [ids[0]] }).success).toBe(false);
  });

  it('refuses a key it does not know, so nothing is saved by mistake (API3)', () => {
    for (const extra of ['slug', 'photoKey', 'version', 'hidden', 'id'])
      expect(create({ [extra]: 'x' }).success, extra).toBe(false);
  });
});

describe('updateWinSchema', () => {
  it('needs the version the admin saw, and the whole item', () => {
    expect(updateWinSchema.safeParse({ ...win }).success).toBe(false);
    expect(
      updateWinSchema.safeParse({ ...win, expectedVersion: 0 }).success,
    ).toBe(false);
    expect(
      updateWinSchema.safeParse({ ...win, expectedVersion: 2 }).success,
    ).toBe(true);
  });

  it('lets an old win without a report be saved', () => {
    expect(
      updateWinSchema.safeParse({
        ...win,
        reportEn: null,
        reportAr: null,
        expectedVersion: 1,
      }).success,
    ).toBe(true);
  });
});
