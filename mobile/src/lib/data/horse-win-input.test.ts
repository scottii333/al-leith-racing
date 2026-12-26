import { checkWin, WIN_LIMITS, type WinInput } from './horse-win-input';

const today = '2026-12-19';
const good: WinInput = {
  raceName: '  Test race  ',
  racecourse: 'Meydan',
  country: 'AE',
  date: '2026-12-18',
  jockey: '',
  metres: '',
  time: '',
  margin: '',
  odds: '',
  field: '',
  prize: '',
  report: '',
};

const problemsOf = (input: WinInput) => {
  const result = checkWin(input, today);
  return result.ok ? [] : result.problems;
};

describe('checkWin', () => {
  it('accepts the four required boxes, trims them and leaves the optional ones out', () => {
    expect(checkWin(good, today)).toEqual({
      ok: true,
      win: {
        raceName: 'Test race',
        racecourse: 'Meydan',
        country: 'AE',
        raceDate: '2026-12-18',
        level: undefined,
        jockey: undefined,
        metres: undefined,
        winningTime: undefined,
        margin: undefined,
        odds: undefined,
        fieldSize: undefined,
        surface: undefined,
        prize: undefined,
        report: undefined,
      },
    });
  });

  it('reads Arabic and Persian digits in the numbers, the time and the odds, and sends 0-9', () => {
    const typed = { ...good, metres: '١٦٠٠', field: '۱۲', time: '١:٣٦.٢٠', odds: '۵/۱' };
    expect(checkWin(typed, today)).toMatchObject({
      ok: true,
      win: { metres: 1600, fieldSize: 12, winningTime: '1:36.20', odds: '5/1' },
    });
  });

  it('keeps every optional box that was filled in, as numbers where our server wants numbers', () => {
    const result = checkWin(
      {
        ...good,
        level: 'G2',
        jockey: ' Test jockey ',
        metres: '1600',
        time: '1:36.20',
        margin: '2 lengths',
        odds: '5/1',
        field: '12',
        surface: 'turf',
        prize: 'AED 100,000 to the winner',
        report: 'Test report about the win.',
      },
      today,
    );
    expect(result).toMatchObject({
      ok: true,
      win: {
        level: 'G2',
        jockey: 'Test jockey',
        metres: 1600,
        winningTime: '1:36.20',
        margin: '2 lengths',
        odds: '5/1',
        fieldSize: 12,
        surface: 'turf',
        prize: 'AED 100,000 to the winner',
        report: 'Test report about the win.',
      },
    });
  });

  it('accepts today but not tomorrow, and not a day that does not exist', () => {
    expect(problemsOf({ ...good, date: '2026-12-19' })).toEqual([]);
    expect(problemsOf({ ...good, date: '2026-12-20' })).toEqual(['future']);
    expect(problemsOf({ ...good, date: '2026-02-30' })).toEqual(['date']);
    expect(problemsOf({ ...good, date: '1899-12-31' })).toEqual(['date']);
    expect(problemsOf({ ...good, date: undefined })).toEqual(['date']);
  });

  it('needs a race name, a racecourse and a country, and stops them being too long', () => {
    expect(problemsOf({ ...good, raceName: '   ' })).toEqual(['raceName']);
    expect(problemsOf({ ...good, raceName: 'a'.repeat(WIN_LIMITS.raceName + 1) })).toEqual([
      'raceName',
    ]);
    expect(problemsOf({ ...good, racecourse: '' })).toEqual(['racecourse']);
    expect(problemsOf({ ...good, racecourse: 'a'.repeat(WIN_LIMITS.racecourse + 1) })).toEqual([
      'racecourse',
    ]);
    expect(problemsOf({ ...good, country: undefined })).toEqual(['country']);
  });

  it('keeps the distance between 800 and 7,200 whole metres', () => {
    expect(problemsOf({ ...good, metres: '800' })).toEqual([]);
    expect(problemsOf({ ...good, metres: '7200' })).toEqual([]);
    expect(problemsOf({ ...good, metres: '799' })).toEqual(['metres']);
    expect(problemsOf({ ...good, metres: '7201' })).toEqual(['metres']);
    expect(problemsOf({ ...good, metres: '16.5' })).toEqual(['metres']);
  });

  it('reads Arabic digits in the distance and the field', () => {
    const result = checkWin({ ...good, metres: '١٦٠٠', field: '١٢' }, today);
    expect(result).toMatchObject({ ok: true, win: { metres: 1600, fieldSize: 12 } });
  });

  it('keeps the field between 2 and 40 runners', () => {
    expect(problemsOf({ ...good, field: '2' })).toEqual([]);
    expect(problemsOf({ ...good, field: '40' })).toEqual([]);
    expect(problemsOf({ ...good, field: '1' })).toEqual(['field']);
    expect(problemsOf({ ...good, field: '41' })).toEqual(['field']);
  });

  it('reads a time the way racing writes it, like our server', () => {
    ['1:36.20', '1:26.2', '55.08', '0:59.9'].forEach((time) => {
      expect(problemsOf({ ...good, time })).toEqual([]);
    });
    ['1:36', '1.36.20', '1:60.00', 'fast', '1:36.200'].forEach((time) => {
      expect(problemsOf({ ...good, time })).toEqual(['time']);
    });
  });

  it('reads odds as a fraction', () => {
    expect(problemsOf({ ...good, odds: '11/4' })).toEqual([]);
    ['5', '5-1', '5/', '1000/1'].forEach((odds) => {
      expect(problemsOf({ ...good, odds })).toEqual(['odds']);
    });
  });

  it('stops optional words that are too long, and names every broken box in form order', () => {
    expect(
      problemsOf({
        ...good,
        raceName: '',
        jockey: 'a'.repeat(WIN_LIMITS.jockey + 1),
        margin: 'a'.repeat(WIN_LIMITS.margin + 1),
        prize: 'a'.repeat(WIN_LIMITS.prize + 1),
        report: 'a'.repeat(WIN_LIMITS.report + 1),
      }),
    ).toEqual(['raceName', 'jockey', 'margin', 'prize', 'report']);
  });
});
