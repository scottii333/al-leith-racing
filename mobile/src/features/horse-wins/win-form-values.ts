import { toIsoDate } from '@/features/races/race-form-values';
import type { HorseWin } from '@/lib/api/horse-wins';
import type { WinInput } from '@/lib/data/horse-win-input';

/** The win form's boxes, as the person fills them in: the day is a date from the picker. */
export type WinForm = Omit<WinInput, 'date'> & { date: Date | undefined };

/** Add a win starts empty. */
export const EMPTY_WIN_FORM: WinForm = {
  raceName: '',
  racecourse: '',
  country: undefined,
  date: undefined,
  level: undefined,
  jockey: '',
  metres: '',
  time: '',
  margin: '',
  odds: '',
  field: '',
  surface: undefined,
  prize: '',
  report: '',
};

/** The boxes as the checks read them: the picked day as "2026-12-18". */
export const asWinInput = (form: WinForm): WinInput => ({
  ...form,
  date: form.date ? toIsoDate(form.date) : undefined,
});

/** A date on the phone's own calendar from "2026-12-18", so the picker shows the same day. */
function dayOf(iso: string): Date {
  const [year = 0, month = 1, day = 1] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** Edit win starts with the win as our server keeps it; a detail never entered is an empty box. */
export function formOfWin(win: HorseWin): WinForm {
  return {
    raceName: win.raceName,
    racecourse: win.racecourse,
    country: win.country,
    date: dayOf(win.raceDate),
    level: win.level,
    jockey: win.jockey ?? '',
    metres: win.metres === undefined ? '' : String(win.metres),
    time: win.winningTime ?? '',
    margin: win.margin ?? '',
    odds: win.odds ?? '',
    field: win.fieldSize === undefined ? '' : String(win.fieldSize),
    surface: win.surface,
    prize: win.prize ?? '',
    report: win.report ?? '',
  };
}

/** True when the boxes say the same as before, so Save has nothing to send. Spaces at the ends do not count. */
export function sameWinForm(a: WinForm, b: WinForm): boolean {
  const said = (form: WinForm) =>
    Object.values(asWinInput(form))
      .map((value) => (value ?? '').trim())
      .join('\n');
  return said(a) === said(b);
}
