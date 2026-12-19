import type { HorseWin } from '@/lib/api/horse-wins';

import { asWinInput, EMPTY_WIN_FORM, formOfWin, sameWinForm } from './win-form-values';

const win: HorseWin = {
  id: 'w1',
  horseId: 'h1',
  raceName: 'Test race upshcawf',
  racecourse: 'Meydan',
  country: 'AE',
  raceDate: '2026-12-18',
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
};

describe('formOfWin', () => {
  it("fills every box from the win, numbers as text and the day as the phone's own date", () => {
    const form = formOfWin(win);
    expect(form).toMatchObject({
      raceName: 'Test race upshcawf',
      country: 'AE',
      level: 'G2',
      metres: '1600',
      time: '1:36.20',
      field: '12',
      surface: 'turf',
    });
    expect(form.date?.getFullYear()).toBe(2026);
    expect(form.date?.getMonth()).toBe(11);
    expect(form.date?.getDate()).toBe(18);
  });

  it('leaves the boxes of details that were never entered empty', () => {
    const form = formOfWin({ ...win, level: undefined, metres: undefined, jockey: undefined });
    expect(form).toMatchObject({ level: undefined, metres: '', jockey: '' });
  });
});

describe('asWinInput', () => {
  it("writes the picked day as year, month and day on the phone's own calendar", () => {
    expect(asWinInput(formOfWin(win)).date).toBe('2026-12-18');
    expect(asWinInput(EMPTY_WIN_FORM).date).toBeUndefined();
  });
});

describe('sameWinForm', () => {
  it('is true for the form as it started, even with spaces added at the ends', () => {
    expect(sameWinForm(formOfWin(win), formOfWin(win))).toBe(true);
    expect(sameWinForm(formOfWin(win), { ...formOfWin(win), margin: ' 2 lengths ' })).toBe(true);
  });

  it('is false once a box, a choice or the day changes', () => {
    expect(sameWinForm(formOfWin(win), { ...formOfWin(win), odds: '6/1' })).toBe(false);
    expect(sameWinForm(formOfWin(win), { ...formOfWin(win), surface: 'dirt' })).toBe(false);
    expect(sameWinForm(formOfWin(win), { ...formOfWin(win), date: new Date(2026, 11, 17) })).toBe(
      false,
    );
  });
});
