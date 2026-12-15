import { useSyncExternalStore } from 'react';

import type { TeamKey } from '@/lib/data/team';
import { clearOnSignOut } from '@/lib/session';

/**
 * A race a trainer adds for one of their own horses (decision 0032); owners and the admin see
 * every trainer's. Until our server exists, races stay on this phone while the app is open and are not
 * shared.
 */
export type TrainerRace = {
  key: string;
  trainer: TeamKey;
  /** One of the trainer's own horses. */
  horseKey: string;
  horse: string;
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

/** The longest words each box takes. Our server will check the same limits. */
export const RACE_LIMITS = { race: 120, racecourse: 80, raceClass: 40 } as const;
/** The shortest and longest flat or jump race, in metres, so a typo is caught. */
export const METRES = { min: 800, max: 7200 } as const;

export type RaceProblem =
  'horse' | 'race' | 'racecourse' | 'date' | 'past' | 'time' | 'metres' | 'raceClass';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

type OwnHorse = { key: string; name: string };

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
  const metres = input.metres?.trim() ?? '';
  return {
    horse: ownHorses.find((own) => own.key === input.horseKey),
    race: input.race.trim(),
    racecourse: input.racecourse.trim(),
    raceClass: input.raceClass?.trim() ?? '',
    date: input.date,
    time: input.time || undefined,
    metres: metres === '' ? undefined : Number(metres),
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
):
  | { ok: true; race: Omit<TrainerRace, 'key' | 'trainer'> }
  | { ok: false; problems: RaceProblem[] } {
  const race = clean(input, ownHorses);
  const problems = RULES.filter(([, broken]) => broken(race, today)).map(([problem]) => problem);
  if (problems.length > 0 || !race.horse || !race.date) return { ok: false, problems };
  return {
    ok: true,
    race: {
      horseKey: race.horse.key,
      horse: race.horse.name,
      race: race.race,
      racecourse: race.racecourse,
      date: race.date,
      time: race.time,
      metres: race.metres,
      raceClass: race.raceClass || undefined,
    },
  };
}

type RaceTime = Pick<TrainerRace, 'date' | 'time'>;

/** Soonest first: the earlier day, then the earlier time; a race without a time ends its day. */
export function bySoonest(a: RaceTime, b: RaceTime): number {
  return a.date.localeCompare(b.date) || (a.time ?? '99:99').localeCompare(b.time ?? '99:99');
}

/** One trainer's races from today on, soonest first. */
export function upcomingRacesOf(
  races: readonly TrainerRace[],
  trainer: TeamKey,
  today: string,
): TrainerRace[] {
  return races.filter((race) => race.trainer === trainer && race.date >= today).sort(bySoonest);
}

// Kept on this phone while the app is open, until our server stores races.
let races: readonly TrainerRace[] = [];
let added = 0;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

clearOnSignOut(() => {
  races = [];
  listeners.forEach((listener) => listener());
});

/** Adds a checked race for a trainer. */
export function addTrainerRace(trainer: TeamKey, race: Omit<TrainerRace, 'key' | 'trainer'>) {
  added += 1;
  races = [...races, { ...race, trainer, key: `race-${trainer}-${added}` }];
  listeners.forEach((listener) => listener());
}

export function getTrainerRaces(): readonly TrainerRace[] {
  return races;
}

/** Every race added on this phone, updated on screen when one is added. */
export function useTrainerRaces(): readonly TrainerRace[] {
  return useSyncExternalStore(subscribe, getTrainerRaces);
}

/** For tests only: start again with no races. */
export function resetTrainerRaces() {
  races = [];
  added = 0;
}
