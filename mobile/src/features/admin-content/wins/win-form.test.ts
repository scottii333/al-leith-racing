import type { AdminWin } from '@/lib/api/admin-content-wins';
import { win as answer } from '@/lib/content/test-answer';
import { readAdminWin } from '@/lib/api/admin-content-wins';

import {
  checkWin,
  dateOfDay,
  dayOfDate,
  digitsOf,
  emptyWinForm,
  formOfWin,
  hasErrors,
  winBody,
  winChanged,
  type WinForm,
} from './win-form';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const saved = readAdminWin({ ...answer, version: 2, hidden: false, odds: '9/1' }) as AdminWin;
const NEW = { report: true, photoAlt: false };

/** A form with every always needed box filled in. */
function filled(): WinForm {
  return {
    ...emptyWinForm(),
    horseId: 'h1',
    raceDate: '2026-12-12',
    country: 'uae',
    raceNameEn: 'Prix',
    raceNameAr: 'جائزة',
    racecourseEn: 'Meydan',
    racecourseAr: 'ميدان',
    categoryEn: 'Group 1',
    categoryAr: 'المجموعة الأولى',
    reportEn: 'Won.',
    reportAr: 'فاز.',
  };
}

describe('formOfWin and winBody', () => {
  it('fills every box from a saved win and sends the same thing back', () => {
    const form = formOfWin(saved);
    expect(form).toMatchObject({
      raceNameEn: 'Prix',
      winningTime: '55.08',
      fieldSize: '16',
      prizeAed: '39600',
      odds: '9/1',
      surface: '',
      photoFocusX: 45,
    });
    expect(form.trainerIds).toEqual(saved.trainerIds);
    expect(winBody(form)).toMatchObject({
      raceNameEn: 'Prix',
      fieldSize: 16,
      prizeAed: 39600,
      odds: '9/1',
      surface: null,
      distanceEn: null,
      photoFocusX: 45,
      trainerIds: saved.trainerIds,
    });
  });

  it('sends an empty or blank box as null and trims the words', () => {
    const body = winBody({ ...filled(), raceNameEn: '  Prix  ', goingEn: '   ', prizeAed: '' });
    expect(body).toMatchObject({ raceNameEn: 'Prix', goingEn: null, prizeAed: null });
  });

  it('reads Arabic digits in the numbers', () => {
    expect(winBody({ ...filled(), fieldSize: '٨', prizeAed: '٩٩٠٠٠' })).toMatchObject({
      fieldSize: 8,
      prizeAed: 99000,
    });
    expect(digitsOf('9a9,0')).toBe('990');
  });

  it('never sends a key our server does not take', () => {
    expect(Object.keys(winBody(filled())).sort()).toEqual(
      [
        'horseId',
        'raceDate',
        'country',
        'grade',
        'surface',
        'winningTime',
        'odds',
        'fieldSize',
        'prizeAed',
        'trainerIds',
        'photoFocusX',
        ...[
          'raceName',
          'racecourse',
          'category',
          'distance',
          'going',
          'jockey',
          'margin',
          'otherTrainer',
          'report',
          'photoAlt',
          'newsPhotoAlt',
        ].flatMap((pair) => [`${pair}En`, `${pair}Ar`]),
      ].sort(),
    );
  });
});

describe('winChanged', () => {
  it('is false for the form as it was filled and true after any change', () => {
    const before = formOfWin(saved);
    expect(winChanged(formOfWin(saved), before)).toBe(false);
    expect(winChanged({ ...before, odds: '10/1' }, before)).toBe(true);
    expect(winChanged({ ...before, trainerIds: [] }, before)).toBe(true);
    expect(winChanged({ ...before, photoFocusX: 10 }, before)).toBe(true);
    expect(winChanged({ ...before, odds: '9/1 ' }, before)).toBe(false);
  });
});

describe('checkWin', () => {
  it('asks for the horse, day, country and the words every win needs', () => {
    const errors = checkWin(emptyWinForm(), NEW);
    expect(Object.keys(errors).sort()).toEqual(
      [
        'categoryAr',
        'categoryEn',
        'country',
        'horseId',
        'raceDate',
        'raceNameAr',
        'raceNameEn',
        'racecourseAr',
        'racecourseEn',
        'reportAr',
        'reportEn',
      ].sort(),
    );
    expect(checkWin(filled(), NEW)).toEqual({});
  });

  it('does not ask for a report from a win that never had one', () => {
    const form = { ...filled(), reportEn: '', reportAr: '' };
    expect(hasErrors(checkWin(form, { report: false, photoAlt: false }))).toBe(false);
    expect(checkWin(form, NEW).reportEn).toBe('required');
  });

  it('asks for the photo description in both languages when a photo waits', () => {
    expect(checkWin(filled(), { report: true, photoAlt: true }).photoAltEn).toBe('required');
  });

  it('wants a pair in both languages and English in English letters', () => {
    const errors = checkWin({ ...filled(), jockeyEn: 'Dan', raceNameEn: 'سباق' }, NEW);
    expect(errors.jockeyAr).toBe('both');
    expect(errors.raceNameEn).toBe('english');
    expect(checkWin({ ...filled(), jockeyAr: 'دان' }, NEW).jockeyEn).toBe('both');
  });

  it('checks the time, the numbers and trainer against another trainer', () => {
    const errors = checkWin(
      {
        ...filled(),
        winningTime: '58:7',
        fieldSize: '1',
        prizeAed: '3000000000',
        trainerIds: ['t'],
        otherTrainerEn: 'Jo Bloggs',
        otherTrainerAr: 'جو',
      },
      NEW,
    );
    expect(errors).toMatchObject({
      winningTime: 'time',
      fieldSize: 'number',
      prizeAed: 'number',
      otherTrainerEn: 'trainerOrOther',
    });
    expect(
      hasErrors(
        checkWin({ ...filled(), winningTime: '1:43.27', fieldSize: '40', prizeAed: '0' }, NEW),
      ),
    ).toBe(false);
  });
});

describe('days', () => {
  it('turns a day into a date at noon and back, in the phone\u2019s own day', () => {
    const date = dateOfDay('2026-12-12');
    expect(date?.getHours()).toBe(12);
    expect(date && dayOfDate(date)).toBe('2026-12-12');
    expect(dateOfDay('')).toBeUndefined();
  });
});
