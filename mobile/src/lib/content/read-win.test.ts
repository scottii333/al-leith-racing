import { readWin } from '@/lib/content/read-win';
import { win } from '@/lib/content/test-answer';

describe('readWin', () => {
  it('reads a win', () => {
    expect(readWin(win)).toMatchObject({
      slug: 'miss-yechance-prix-2026',
      raceDate: '2026-10-04',
      grade: 'G1',
      fieldSize: 16,
      prizeAed: 39600,
      photoFocusX: 45,
      winningTime: '55.08',
      odds: '9/1',
    });
  });

  it('leaves out odds that are empty or longer than our server allows', () => {
    expect(readWin({ ...win, odds: null })?.odds).toBeUndefined();
    expect(readWin({ ...win, odds: '1'.repeat(21) })?.odds).toBeUndefined();
  });

  it('leaves out a grade, surface or number it does not know', () => {
    const read = readWin({
      ...win,
      grade: 'G9',
      surface: 'ice',
      fieldSize: 1,
      prizeAed: -5,
      photoFocusX: 101,
    });
    expect(read).toMatchObject({
      grade: undefined,
      surface: undefined,
      fieldSize: undefined,
      prizeAed: undefined,
      photoFocusX: undefined,
    });
  });

  it.each([
    ['an unknown country', { country: 'mars' }],
    ['a bad date', { raceDate: '2026-02-31' }],
    ['a date written another way', { raceDate: '20/11/2026' }],
    ['a made-up slug', { slug: '../x' }],
    ['no horse', { horseId: null }],
    ['no English race name', { raceNameEn: '' }],
    ['no Arabic racecourse', { racecourseAr: null }],
  ])('drops a win with %s', (_why, change) => {
    expect(readWin({ ...win, ...change })).toBeUndefined();
  });

  it('keeps a win with no report, as a few early wins have none', () => {
    expect(readWin({ ...win, reportEn: null, reportAr: null })).toMatchObject({
      slug: win.slug,
      reportEn: undefined,
    });
  });

  it('drops half a pair of optional words', () => {
    expect(readWin({ ...win, jockeyAr: null })).toMatchObject({
      jockeyEn: undefined,
      jockeyAr: undefined,
    });
  });
});
