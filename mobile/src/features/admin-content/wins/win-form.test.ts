import type { AdminWin } from '@/lib/api/admin-content-wins';
import { win as answer } from '@/lib/content/test-answer';
import { readAdminWin } from '@/lib/api/admin-content-wins';

import {
  checkWin,
  dateOfDay,
  dayOfDate,
  emptyWinForm,
  formOfWin,
  hasErrors,
  winBody,
  winChanged,
  winErrorWords,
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
    racecourseEn: 'Meydan',
    categoryEn: 'Group 1',
    reportEn: 'Won.',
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

  it('has no Arabic box in the form to fill', () => {
    expect(Object.keys(emptyWinForm()).some((key) => key.endsWith('Ar'))).toBe(false);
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
  });

  it('sends a time and odds typed with Arabic digits as 0-9, and the words as typed', () => {
    const form = { ...filled(), winningTime: '١:٤٣.٢٧', odds: '۹/۱', goingEn: 'Good ٢' };
    expect(checkWin(form, NEW)).toEqual({});
    expect(winBody(form)).toMatchObject({ winningTime: '1:43.27', odds: '9/1', goingEn: 'Good ٢' });
  });

  it('never sends a key our server does not take, and never an Arabic one', () => {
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
        ].map((text) => `${text}En`),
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
        'categoryEn',
        'country',
        'horseId',
        'raceDate',
        'raceNameEn',
        'racecourseEn',
        'reportEn',
      ].sort(),
    );
    expect(checkWin(filled(), NEW)).toEqual({});
  });

  it('does not ask for a report from a win that never had one', () => {
    const form = { ...filled(), reportEn: '' };
    expect(hasErrors(checkWin(form, { report: false, photoAlt: false }))).toBe(false);
    expect(checkWin(form, NEW).reportEn).toBe('required');
  });

  it('asks for the photo description when a photo waits', () => {
    expect(checkWin(filled(), { report: true, photoAlt: true }).photoAltEn).toBe('required');
  });

  it('wants English letters in every box and never asks for Arabic', () => {
    const errors = checkWin({ ...filled(), jockeyEn: 'Dan', raceNameEn: 'سباق' }, NEW);
    expect(errors).toEqual({ raceNameEn: 'english' });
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

  it('takes another trainer only by full name, as our server does', () => {
    const errorFor = (otherTrainerEn: string) =>
      checkWin({ ...filled(), otherTrainerEn }, NEW).otherTrainerEn;
    expect(errorFor('J Bloggs')).toBe('nameInitials');
    expect(errorFor('J. Bloggs')).toBe('nameLetters');
    expect(errorFor('x'.repeat(81))).toBe('nameLong');
    expect(errorFor('جون سميث')).toBe('english');
    expect(errorFor('  ')).toBeUndefined();
    const fullNames = [
      'Joe Bloggs',
      'Jean-Claude',
      "Joe O'Bloggs",
      'Joe O’Bloggs',
      'Joe  Bloggs',
      'Joe',
    ];
    expect(fullNames.filter(errorFor)).toEqual([]);
  });
});

describe('winErrorWords', () => {
  it('has words for a box problem and for a name problem', () => {
    expect(winErrorWords('time')).toBe('adminContent.wins.errors.time');
    expect(winErrorWords('nameInitials')).toBe('admin.errors.nameInitials');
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
