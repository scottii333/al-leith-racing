import type { StableFigures } from '@/lib/api/admin-content-stable';

import {
  changedKeys,
  dayFrom,
  digitsOf,
  figureProblem,
  figuresFrom,
  FIGURES,
  formFrom,
  formProblems,
  isChanged,
  isoDayOf,
  maxDigits,
  rowsOf,
  uaeToday,
} from './stable-form';

const LOADED: StableFigures = {
  horsesTotal: 103,
  stables: 14,
  countries: 4,
  winsTotal: 29,
  uae: { wins: 16, runs: 82, placings: 19, prizeAed: 2280470 },
  europe: { franceWins: 8, ukWins: 5, placings: 28 },
  asOf: '2026-12-12',
};

describe('digitsOf', () => {
  it('keeps digits only and drops the marks', () => {
    expect(digitsOf('2,280,470', 'uaePrizeAed')).toBe('2280470');
    expect(digitsOf('1 0a3', 'horsesTotal')).toBe('103');
    expect(digitsOf('-5.5', 'horsesTotal')).toBe('55');
  });

  it('reads Arabic-Indic and Persian digits as ordinary ones', () => {
    expect(digitsOf('١٠٣', 'horsesTotal')).toBe('103');
    expect(digitsOf('۱۴', 'stables')).toBe('14');
  });

  it('drops leading zeros but keeps a single zero', () => {
    expect(digitsOf('007', 'stables')).toBe('7');
    expect(digitsOf('0', 'stables')).toBe('0');
    expect(digitsOf('00', 'stables')).toBe('0');
  });

  it('stops at as many digits as the most that figure may be', () => {
    expect(maxDigits('stables')).toBe(3);
    expect(digitsOf('123456', 'stables')).toBe('123');
    expect(digitsOf('99999999999', 'uaePrizeAed')).toBe('9999999999');
  });
});

describe('the form', () => {
  it('holds every figure as digits and the day as written', () => {
    const form = formFrom(LOADED);
    expect(form.asOf).toBe('2026-12-12');
    expect(form.digits.uaePrizeAed).toBe('2280470');
    expect(Object.keys(form.digits)).toHaveLength(11);
    expect(FIGURES).toHaveLength(11);
  });

  it('gives back the figures it was made from', () => {
    expect(figuresFrom(formFrom(LOADED))).toEqual(LOADED);
  });

  it('is unchanged until a figure or the day differs', () => {
    const form = formFrom(LOADED);
    expect(isChanged(form, LOADED)).toBe(false);
    expect(isChanged({ ...form, asOf: '2026-12-13' }, LOADED)).toBe(true);
    expect(isChanged({ ...form, digits: { ...form.digits, stables: '15' } }, LOADED)).toBe(true);
    expect(isChanged({ ...form, digits: { ...form.digits, stables: '14' } }, LOADED)).toBe(false);
  });
});

describe('the checks', () => {
  it('refuses an empty box, and a figure past its limit', () => {
    expect(figureProblem('stables', '')).toBe('whole');
    expect(figureProblem('stables', '1000')).toBe('tooBig');
    expect(figureProblem('stables', '999')).toBeUndefined();
    expect(figureProblem('countries', '100')).toBe('tooBig');
    expect(figureProblem('countries', '99')).toBeUndefined();
    expect(figureProblem('uaePrizeAed', '2000000001')).toBe('tooBig');
    expect(figureProblem('uaePrizeAed', '2000000000')).toBeUndefined();
    expect(figureProblem('winsTotal', '0')).toBeUndefined();
  });

  it('finds nothing wrong in what was loaded, and names the box that is wrong', () => {
    const form = formFrom(LOADED);
    expect(formProblems(form)).toEqual([]);
    expect(
      formProblems({ ...form, digits: { ...form.digits, horsesTotal: '', ukWins: '10000' } }),
    ).toEqual([
      { key: 'horsesTotal', problem: 'whole' },
      { key: 'ukWins', problem: 'tooBig' },
    ]);
  });
});

describe('the day', () => {
  it('goes to a date and back without moving a day', () => {
    expect(isoDayOf(dayFrom('2026-12-12'))).toBe('2026-12-12');
    expect(isoDayOf(dayFrom('2026-01-01'))).toBe('2026-01-01');
  });

  it('is the UAE day, which is ahead of the UTC day late in the evening', () => {
    // 23:30 UTC on the 19th is already 03:30 on the 20th in Dubai.
    expect(isoDayOf(uaeToday(new Date('2026-12-19T23:30:00Z')))).toBe('2026-12-20');
    expect(isoDayOf(uaeToday(new Date('2026-12-20T10:00:00Z')))).toBe('2026-12-20');
  });
});

describe('the changed figures', () => {
  const form = formFrom(LOADED);

  it('names none when nothing was typed', () => {
    expect(changedKeys(form, LOADED)).toEqual([]);
  });

  it('names each figure that differs, in tile order, and ignores the day', () => {
    const typed = {
      ...form,
      asOf: '2026-12-13',
      digits: { ...form.digits, uaePrizeAed: '1', horsesTotal: '104' },
    };
    expect(changedKeys(typed, LOADED)).toEqual(['horsesTotal', 'uaePrizeAed']);
  });

  it('forgets a figure typed back to what it was', () => {
    const typed = { ...form, digits: { ...form.digits, stables: '15' } };
    expect(changedKeys({ ...typed, digits: { ...typed.digits, stables: '14' } }, LOADED)).toEqual(
      [],
    );
  });
});

describe('the tile rows', () => {
  it('puts four figures in two lines of two', () => {
    expect(rowsOf(['horsesTotal', 'stables', 'countries', 'winsTotal'])).toEqual([
      { keys: ['horsesTotal', 'stables'], spacer: false },
      { keys: ['countries', 'winsTotal'], spacer: false },
    ]);
  });

  it('leaves a gap beside the last of an odd group', () => {
    expect(rowsOf(['franceWins', 'ukWins', 'europePlacings'])).toEqual([
      { keys: ['franceWins', 'ukWins'], spacer: false },
      { keys: ['europePlacings'], spacer: true },
    ]);
  });

  it('gives the prize money, which has a unit, a whole line', () => {
    expect(rowsOf(['uaeWins', 'uaeRuns', 'uaePlacings', 'uaePrizeAed'])).toEqual([
      { keys: ['uaeWins', 'uaeRuns'], spacer: false },
      { keys: ['uaePlacings'], spacer: true },
      { keys: ['uaePrizeAed'], spacer: false },
    ]);
  });
});
