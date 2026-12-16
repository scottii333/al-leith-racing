import type { UpcomingRace } from '@/lib/api/races';

/** The race form's boxes, as the person fills them in. */
export type RaceForm = {
  horseKey: string | undefined;
  race: string;
  racecourse: string;
  date: Date | undefined;
  time: Date | undefined;
  metres: string;
  raceClass: string;
};

/** Add a race starts empty. */
export const EMPTY_RACE_FORM: RaceForm = {
  horseKey: undefined,
  race: '',
  racecourse: '',
  date: undefined,
  time: undefined,
  metres: '',
  raceClass: '',
};

/** "2026-11-22" from a picked date, on the phone's own calendar day. */
export function toIsoDate(value: Date): string {
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${value.getFullYear()}-${month}-${day}`;
}

/** "14:30" from a picked time. */
export function toTime(value: Date): string {
  const hours = String(value.getHours()).padStart(2, '0');
  const minutes = String(value.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/** The picked day and time as the checks read them: "2026-11-22" and "14:30". */
export const asInput = (form: RaceForm) => ({
  ...form,
  date: form.date ? toIsoDate(form.date) : undefined,
  time: form.time ? toTime(form.time) : undefined,
});

/** A date on the phone's own calendar from "2026-11-22", at the given hour and minute. */
function localDay(iso: string, hours = 0, minutes = 0): Date {
  const [year = 0, month = 1, day = 1] = iso.split('-').map(Number);
  return new Date(year, month - 1, day, hours, minutes);
}

/** "19:30" on the race's day, or nothing when the race has no time. */
function localTime(iso: string, time: string | undefined): Date | undefined {
  if (!time) return undefined;
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return localDay(iso, hours, minutes);
}

/** Edit race starts with the race as our server keeps it, on the phone's own calendar and clock. */
export function formOfRace(race: UpcomingRace): RaceForm {
  return {
    horseKey: race.horseSlug,
    race: race.race,
    racecourse: race.racecourse,
    date: localDay(race.date),
    time: localTime(race.date, race.time),
    metres: race.metres === undefined ? '' : String(race.metres),
    raceClass: race.raceClass ?? '',
  };
}

/** True when the boxes say the same as before, so Save has nothing to send. Spaces at the ends do not count. */
export function sameRaceForm(a: RaceForm, b: RaceForm): boolean {
  const said = (form: RaceForm) => {
    const input = asInput(form);
    return [
      input.horseKey,
      input.race,
      input.racecourse,
      input.date,
      input.time,
      input.metres,
      input.raceClass,
    ]
      .map((value) => (value ?? '').trim())
      .join('\n');
  };
  return said(a) === said(b);
}
