import { checkFullName, NAME_PROBLEM_WORDS, type NameProblem } from '@/features/admin/member-input';
import type { MessageKey } from '@/i18n';
import { onlyDigits, toAsciiDigits } from '@/lib/ascii-digits';
import type { AdminWin } from '@/lib/api/admin-content-wins';
import { WIN_COUNTRIES, type WinCountry } from '@/lib/content/types';

/** The most letters each box takes, the same numbers our server and database keep (contract section 6). */
export const WIN_LIMITS = {
  raceName: 120,
  racecourse: 80,
  category: 80,
  distance: 40,
  going: 40,
  jockey: 80,
  margin: 40,
  otherTrainer: 80,
  odds: 20,
  report: 2000,
  photoAlt: 300,
  newsPhotoAlt: 300,
} as const;

/** The most characters a single box takes: the time, the odds and the two numbers. */
export const SINGLE_LIMITS = { winningTime: 8, odds: 20, fieldSize: 2, prizeAed: 10 } as const;

/** The boxes that hold words, in English only: the server writes the Arabic (decision 0105). */
export const WIN_TEXTS = [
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
] as const;
export type WinText = (typeof WIN_TEXTS)[number];

const SINGLE = [
  'horseId',
  'raceDate',
  'country',
  'grade',
  'surface',
  'winningTime',
  'odds',
  'fieldSize',
  'prizeAed',
] as const;
export type WinSingle = (typeof SINGLE)[number];

export type WinTextField = WinSingle | `${WinText}En`;

/** Everything the editor holds, as typed: text for every box, the trainers chosen, and where the photo is centred. */
export type WinForm = Record<WinTextField, string> & {
  trainerIds: string[];
  photoFocusX: number | undefined;
};

const TEXT_FIELDS: readonly WinTextField[] = [
  ...SINGLE,
  ...WIN_TEXTS.map((text) => `${text}En` as const),
];

/** A form with nothing in it, for Add win. */
export function emptyWinForm(): WinForm {
  const text = Object.fromEntries(TEXT_FIELDS.map((field) => [field, ''])) as Record<
    WinTextField,
    string
  >;
  return { ...text, trainerIds: [], photoFocusX: undefined };
}

/** The form filled from a saved win. */
export function formOfWin(win: AdminWin): WinForm {
  const form = emptyWinForm();
  const saved = win as unknown as Record<string, unknown>;
  for (const field of TEXT_FIELDS) {
    const value = saved[field];
    form[field] = value === undefined || value === null ? '' : String(value);
  }
  return { ...form, trainerIds: [...win.trainerIds], photoFocusX: win.photoFocusX };
}

/** True when anything differs from what the form was filled with. */
export function winChanged(now: WinForm, before: WinForm): boolean {
  return (
    TEXT_FIELDS.some((field) => now[field].trim() !== before[field].trim()) ||
    now.trainerIds.join() !== before.trainerIds.join() ||
    now.photoFocusX !== before.photoFocusX
  );
}

/** What our server takes (contract section 5): every box in English, an empty one as null, the numbers as numbers. */
export function winBody(form: WinForm): Record<string, unknown> {
  const body: Record<string, unknown> = {
    trainerIds: form.trainerIds,
    photoFocusX: form.photoFocusX ?? null,
  };
  for (const field of TEXT_FIELDS) {
    // The words stay as typed; the other boxes are sent with digits 0-9, whichever keyboard wrote them.
    const value = field.endsWith('En') ? form[field].trim() : toAsciiDigits(form[field].trim());
    if (field === 'fieldSize' || field === 'prizeAed') {
      body[field] = value === '' ? null : Number(value);
    } else {
      body[field] = value === '' ? null : value;
    }
  }
  return body;
}

type BoxError = 'required' | 'english' | 'time' | 'number' | 'trainerOrOther';
export type WinError = BoxError | NameProblem;
export type WinErrors = Partial<Record<WinTextField, WinError>>;

const isNameProblem = (error: WinError): error is NameProblem => error in NAME_PROBLEM_WORDS;

/** The words under a box. A name has the same words here as in an invite. */
export const winErrorWords = (error: WinError): MessageKey =>
  isNameProblem(error) ? NAME_PROBLEM_WORDS[error] : `adminContent.wins.errors.${error}`;

const REQUIRED: readonly WinTextField[] = [
  'horseId',
  'raceDate',
  'country',
  'raceNameEn',
  'racecourseEn',
  'categoryEn',
];
const TIME = /^([0-9]:)?[0-5]?[0-9]\.[0-9]{1,2}$/;
const LATIN = /\p{Script=Latin}/u;

function numberBad(value: string, low: number, high: number): boolean {
  if (value.trim() === '') return false;
  const number = Number(onlyDigits(value));
  return !/^\d+$/.test(onlyDigits(value)) || number < low || number > high;
}

/** What a form must hold beyond the always needed boxes. */
export type WinNeeds = {
  /** True for a new win and for one that already has a report: it cannot be emptied. */
  report: boolean;
  /** True while a photo waits to be sent with a new win, which needs its description first. */
  photoAlt: boolean;
};

const filled = (form: WinForm, field: WinTextField) => form[field].trim() !== '';

function missingBoxes(form: WinForm, needs: WinNeeds): WinErrors {
  const needed: WinTextField[] = [...REQUIRED];
  if (needs.report) needed.push('reportEn');
  if (needs.photoAlt) needed.push('photoAltEn');
  return Object.fromEntries(
    needed.filter((field) => !filled(form, field)).map((field) => [field, 'required']),
  );
}

/** A box with words in it but no English letter. */
function englishProblems(form: WinForm): WinErrors {
  const errors: WinErrors = {};
  for (const text of WIN_TEXTS) {
    const en = `${text}En` as const;
    if (filled(form, en) && !LATIN.test(form[en])) errors[en] = 'english';
  }
  return errors;
}

function singleProblems(form: WinForm): WinErrors {
  const errors: WinErrors = {};
  if (filled(form, 'winningTime') && !TIME.test(toAsciiDigits(form.winningTime.trim())))
    errors.winningTime = 'time';
  if (numberBad(form.fieldSize, 2, 40)) errors.fieldSize = 'number';
  if (numberBad(form.prizeAed, 0, 2_000_000_000)) errors.prizeAed = 'number';
  if (filled(form, 'otherTrainerEn')) {
    errors.otherTrainerEn =
      form.trainerIds.length > 0 ? 'trainerOrOther' : checkFullName(form.otherTrainerEn);
  }
  return errors;
}

/**
 * What is wrong with the boxes, so each can say so under itself before anything is sent. Our
 * server checks all of it again.
 */
export function checkWin(form: WinForm, needs: WinNeeds): WinErrors {
  return { ...singleProblems(form), ...englishProblems(form), ...missingBoxes(form, needs) };
}

/** True when any box has a problem. */
export const hasErrors = (errors: WinErrors) => Object.values(errors).some(Boolean);

/** A win's day as a date at noon, so no time zone moves it to the next or last day. */
export function dateOfDay(day: string): Date | undefined {
  const [year, month, date] = day.split('-').map(Number);
  if (!year || !month || !date) return undefined;
  return new Date(year, month - 1, date, 12);
}

/** A chosen date as `YYYY-MM-DD`, in the phone's own day. */
export function dayOfDate(date: Date): string {
  const two = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

export const isWinCountry = (value: string): value is WinCountry =>
  WIN_COUNTRIES.some((known) => known === value);
