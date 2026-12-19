import { toAsciiDigits } from '@/lib/ascii-digits';

/**
 * A race a trainer adds for one of their own horses, once the form is checked (decision 0032). Our
 * server keeps it; owners and the admin see every trainer's.
 */
export type CheckedRace = {
  /** Our server's id of one of the trainer's own horses, so what is sent is always the horse chosen. */
  horseId: string;
  race: string;
  racecourse: string;
  /** "2026-11-22", the local day of the race. */
  date: string;
  /** "14:30", optional. */
  time?: string;
  /** In metres, optional. */
  metres?: number;
  /** "Group 3", "Handicap", optional. */
  raceClass?: string;
};

/** What the Add a race form sends, before it is checked. */
export type RaceInput = {
  horseKey?: string;
  race: string;
  racecourse: string;
  date?: string;
  time?: string;
  metres?: string;
  raceClass?: string;
};

/** The longest words each box takes. Our server checks the same limits. */
export const RACE_LIMITS = { race: 120, racecourse: 80, raceClass: 40 } as const;
/** The shortest and longest flat or jump race, in metres, so a typo is caught. */
const METRES = { min: 800, max: 7200 } as const;

export type RaceProblem =
  'horse' | 'race' | 'racecourse' | 'date' | 'past' | 'time' | 'metres' | 'raceClass';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** One of the trainer's own horses from our server: its link key (what the form keeps) and its id. */
type OwnHorse = { id: string; key: string };

/** The form's words trimmed, the horse looked up among the trainer's own, the distance as a number. */
type CleanInput = {
  horse?: OwnHorse;
  race: string;
  racecourse: string;
  raceClass: string;
  date?: string;
  time?: string;
  metres?: number;
};

function clean(input: RaceInput, ownHorses: readonly OwnHorse[]): CleanInput {
  const metres = toAsciiDigits(input.metres?.trim() ?? '');
  return {
    horse: ownHorses.find((own) => own.key === input.horseKey),
    race: input.race.trim(),
    racecourse: input.racecourse.trim(),
    raceClass: input.raceClass?.trim() ?? '',
    date: input.date,
    time: input.time || undefined,
    metres: metres === '' ? undefined : /^\d+$/.test(metres) ? Number(metres) : Number.NaN,
  };
}

const tooLong = (words: string, limit: number) => words === '' || words.length > limit;

/** Each rule names the problem it finds. The order is the order of the boxes on the form. */
const RULES: readonly [RaceProblem, (race: CleanInput, today: string) => boolean][] = [
  ['horse', (race) => !race.horse],
  ['race', (race) => tooLong(race.race, RACE_LIMITS.race)],
  ['racecourse', (race) => tooLong(race.racecourse, RACE_LIMITS.racecourse)],
  ['date', (race) => !race.date || !ISO_DATE.test(race.date)],
  ['past', (race, today) => !!race.date && ISO_DATE.test(race.date) && race.date < today],
  ['time', (race) => !!race.time && !TIME.test(race.time)],
  [
    'metres',
    (race) =>
      race.metres !== undefined &&
      (!Number.isInteger(race.metres) || race.metres < METRES.min || race.metres > METRES.max),
  ],
  ['raceClass', (race) => race.raceClass.length > RACE_LIMITS.raceClass],
];

/**
 * Checks the form: only the trainer's own horses, a date today or later, and every box trimmed and
 * within its limit. Returns the problems, or the clean race.
 */
export function checkRace(
  input: RaceInput,
  ownHorses: readonly OwnHorse[],
  today: string,
): { ok: true; race: CheckedRace } | { ok: false; problems: RaceProblem[] } {
  const race = clean(input, ownHorses);
  const problems = RULES.filter(([, broken]) => broken(race, today)).map(([problem]) => problem);
  if (problems.length > 0 || !race.horse || !race.date) return { ok: false, problems };
  return {
    ok: true,
    race: {
      horseId: race.horse.id,
      race: race.race,
      racecourse: race.racecourse,
      date: race.date,
      time: race.time,
      metres: race.metres,
      raceClass: race.raceClass || undefined,
    },
  };
}

type RaceTime = Pick<CheckedRace, 'date' | 'time'>;

/** Soonest first: the earlier day, then the earlier time; a race without a time ends its day. */
export function bySoonest(a: RaceTime, b: RaceTime): number {
  return a.date.localeCompare(b.date) || (a.time ?? '99:99').localeCompare(b.time ?? '99:99');
}

/** The races from today on, soonest first, so a list kept open past midnight drops yesterday's. */
export function upcomingRacesOf<Race extends RaceTime>(
  races: readonly Race[],
  today: string,
): Race[] {
  return races.filter((race) => race.date >= today).sort(bySoonest);
}
