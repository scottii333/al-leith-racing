import { toAsciiDigits } from '@/lib/ascii-digits';
import { BRED_IN_CHOICES } from '@/lib/data/horse-input';
import type { BredIn } from '@/lib/data/stable-horses';

/** The countries of a win: the same list as a horse's "bred in". */
export const WIN_COUNTRIES: readonly BredIn[] = BRED_IN_CHOICES;
/** The levels of a race on the calendar, written as our server takes them (rule R28). */
export const WIN_LEVELS = ['G1', 'G2', 'G3', 'listed', 'maiden', 'conditions', 'handicap'] as const;
export type WinLevel = (typeof WIN_LEVELS)[number];
export const WIN_SURFACES = ['turf', 'dirt', 'all_weather'] as const;
export type WinSurface = (typeof WIN_SURFACES)[number];

/** The longest words each box takes. Our server checks the same limits. */
export const WIN_LIMITS = {
  raceName: 120,
  racecourse: 80,
  jockey: 80,
  margin: 40,
  prize: 40,
  report: 2000,
} as const;
/** The shortest and longest race, in metres, as for a race entry. */
const WIN_METRES = { min: 800, max: 7200 } as const;
/** The fewest and most runners in a race. */
const WIN_FIELD = { min: 2, max: 40 } as const;
/** A win cannot be older than this year, so a typo in the year is caught. */
const WIN_FIRST_DATE = '1900-01-01';

/** What the Add a win form holds, before it is checked: every box as the person wrote it. */
export type WinInput = {
  raceName: string;
  racecourse: string;
  country?: BredIn;
  /** "2026-12-18". */
  date?: string;
  level?: WinLevel;
  jockey: string;
  metres: string;
  time: string;
  margin: string;
  odds: string;
  field: string;
  surface?: WinSurface;
  prize: string;
  report: string;
};

/** A win that passed the checks, in the words of our server. A blank optional box is left out. */
export type CheckedWin = {
  raceName: string;
  racecourse: string;
  country: BredIn;
  raceDate: string;
  level?: WinLevel;
  jockey?: string;
  metres?: number;
  winningTime?: string;
  margin?: string;
  odds?: string;
  fieldSize?: number;
  surface?: WinSurface;
  prize?: string;
  report?: string;
};

export type WinProblem =
  | 'raceName'
  | 'racecourse'
  | 'country'
  | 'date'
  | 'future'
  | 'jockey'
  | 'metres'
  | 'time'
  | 'margin'
  | 'odds'
  | 'field'
  | 'prize'
  | 'report';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
// Racing's way: "1:36.20", "1:26.2" or "55.08", as our server reads it.
const TIME = /^([0-9]:)?[0-5]?[0-9]\.[0-9]{1,2}$/;
// Fractional odds such as "5/1" or "11/4".
const ODDS = /^[0-9]{1,3}\/[0-9]{1,3}$/;

const trimmed = (value: string) => value.trim();
const blank = (value: string) => trimmed(value) === '';
const tooLong = (value: string, max: number) => trimmed(value).length > max;
const emptyOrTooLong = (value: string, max: number) => blank(value) || tooLong(value, max);

/** True when "2026-02-30" and the like are refused: the day must exist on the calendar. */
function isRealDay(iso: string): boolean {
  if (!ISO_DATE.test(iso)) return false;
  const [year = 0, month = 1, day = 1] = iso.split('-').map(Number);
  const check = new Date(Date.UTC(year, month - 1, day));
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

/** A box of whole digits, or nothing when it is blank; `NaN` for anything else, so it fails its range. */
function whole(value: string): number | undefined {
  const text = toAsciiDigits(trimmed(value));
  return text === '' ? undefined : /^\d+$/.test(text) ? Number(text) : Number.NaN;
}

const outside = (value: number | undefined, min: number, max: number) =>
  value !== undefined && !(value >= min && value <= max);

const optionalText = (value: string, max: number) => !blank(value) && tooLong(value, max);

/** Each rule names the problem it finds. The order is the order of the boxes on the form. */
const RULES: readonly [WinProblem, (input: WinInput, today: string) => boolean][] = [
  ['raceName', (input) => emptyOrTooLong(input.raceName, WIN_LIMITS.raceName)],
  ['racecourse', (input) => emptyOrTooLong(input.racecourse, WIN_LIMITS.racecourse)],
  ['country', (input) => !input.country || !WIN_COUNTRIES.includes(input.country)],
  ['date', (input) => !input.date || !isRealDay(input.date) || input.date < WIN_FIRST_DATE],
  ['future', (input, today) => !!input.date && isRealDay(input.date) && input.date > today],
  ['jockey', (input) => optionalText(input.jockey, WIN_LIMITS.jockey)],
  ['metres', (input) => outside(whole(input.metres), WIN_METRES.min, WIN_METRES.max)],
  ['time', (input) => !blank(input.time) && !TIME.test(toAsciiDigits(trimmed(input.time)))],
  ['margin', (input) => optionalText(input.margin, WIN_LIMITS.margin)],
  ['odds', (input) => !blank(input.odds) && !ODDS.test(toAsciiDigits(trimmed(input.odds)))],
  ['field', (input) => outside(whole(input.field), WIN_FIELD.min, WIN_FIELD.max)],
  ['prize', (input) => optionalText(input.prize, WIN_LIMITS.prize)],
  ['report', (input) => optionalText(input.report, WIN_LIMITS.report)],
];

const orNothing = (value: string) => (blank(value) ? undefined : trimmed(value));

/**
 * Checks the Add a win form the way our server does, so a typo shows on the phone first: the race
 * name, racecourse, country and a real day that is not in the future, and every optional box within
 * its limit. Returns the problems, or the clean win.
 */
export function checkWin(
  input: WinInput,
  today: string,
): { ok: true; win: CheckedWin } | { ok: false; problems: WinProblem[] } {
  const problems = RULES.filter(([, broken]) => broken(input, today)).map(([problem]) => problem);
  if (problems.length > 0 || !input.country || !input.date) return { ok: false, problems };
  return {
    ok: true,
    win: {
      raceName: trimmed(input.raceName),
      racecourse: trimmed(input.racecourse),
      country: input.country,
      raceDate: input.date,
      level: input.level,
      jockey: orNothing(input.jockey),
      metres: whole(input.metres),
      winningTime: orNothing(toAsciiDigits(input.time)),
      margin: orNothing(input.margin),
      odds: orNothing(toAsciiDigits(input.odds)),
      fieldSize: whole(input.field),
      surface: input.surface,
      prize: orNothing(input.prize),
      report: orNothing(input.report),
    },
  };
}
