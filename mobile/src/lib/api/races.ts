import { useQuery } from '@tanstack/react-query';

import { ApiFailure, type createApiClient } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { useSession } from '@/lib/session';

/** An upcoming race from our server, with the trainer's account (decision 0063), not a Team page key. */
export type UpcomingRace = {
  key: string;
  trainerId: string;
  trainerName: string;
  horse: string;
  race: string;
  racecourse: string;
  /** "2026-11-22", the day of the race in the UAE. */
  date: string;
  /** "14:30", optional. */
  time?: string;
  metres?: number;
  raceClass?: string;
};

type ApiCall = ReturnType<typeof createApiClient>;

/** The most our server sends in one page. */
const PAGE_SIZE = 50;
/** A stop for a server that keeps saying "there is more", so the app never asks forever. */
const MAX_PAGES = 10;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

const record = (value: unknown): Record<string, unknown> | undefined =>
  typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : undefined;
const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value : undefined;

/** The parts every race must have; the rest are optional. */
type RaceCore = Omit<UpcomingRace, 'time' | 'metres' | 'raceClass'>;

function complete(core: { [Part in keyof RaceCore]: string | undefined }): core is RaceCore {
  return Object.values(core).every((part) => part !== undefined);
}

const day = (value: unknown) => {
  const date = text(value);
  return date && ISO_DATE.test(date) ? date : undefined;
};

// Postgres sends "19:30:00"; the card shows hours and minutes.
const clock = (value: unknown) => {
  const time = text(value);
  return time && CLOCK.test(time) ? time.slice(0, 5) : undefined;
};

const wholeNumber = (value: unknown) =>
  typeof value === 'number' && Number.isInteger(value) ? value : undefined;

/** One row of the answer, or nothing when its shape is wrong, so one bad row never blanks the list. */
export function readRace(value: unknown): UpcomingRace | undefined {
  const row = record(value) ?? {};
  const trainer = record(row.trainer);
  const core = {
    key: text(row.id),
    trainerId: text(trainer?.id),
    trainerName: text(trainer?.fullName),
    horse: text(record(row.horse)?.name),
    race: text(row.raceName),
    racecourse: text(row.racecourse),
    date: day(row.raceDate),
  };
  if (!complete(core)) return undefined;
  return {
    ...core,
    time: clock(row.startTime),
    metres: wholeNumber(row.metres),
    raceClass: text(row.raceClass),
  };
}

/** A page of races and where the next one starts, or nothing when the answer is not a page. */
export function readRacePage(data: unknown): { races: UpcomingRace[]; next?: string } | undefined {
  const page = record(data);
  if (!page || !Array.isArray(page.items)) return undefined;
  const races = page.items.map(readRace).filter((race) => race !== undefined);
  return { races, next: text(page.next) };
}

/** Every upcoming race the person may see, page after page. Our server shows a trainer only their own (R3). */
export async function loadUpcomingRaces(
  call: ApiCall,
  signal?: AbortSignal,
): Promise<UpcomingRace[]> {
  const races: UpcomingRace[] = [];
  let after: string | undefined;
  for (let page = 0; page < MAX_PAGES; page += 1) {
    // A sign-out cancels the load; stopping here means no later page goes out with the next person's pass.
    if (signal?.aborted) throw new Error('The races load was cancelled');
    const from = after ? `&after=${encodeURIComponent(after)}` : '';
    const answer = await call(`/race-entries?limit=${PAGE_SIZE}${from}`);
    if (!answer.ok) throw new ApiFailure(answer.problem);
    const read = readRacePage(answer.data);
    // An answer of the wrong shape is our server misbehaving, which may pass like a busy server.
    if (!read) throw new ApiFailure('unavailable');
    races.push(...read.races);
    if (!read.next) break;
    after = read.next;
  }
  return races;
}

/**
 * The owners' and admin's upcoming races. The saved copy is labelled with the person, so it can
 * never be shown to someone else (decision 0067).
 */
export function useUpcomingRaces() {
  const session = useSession();
  const person = session?.role === 'trainer' ? undefined : session?.userId;
  const query = useQuery({
    queryKey: ['races', 'upcoming', person],
    queryFn: ({ signal }) => loadUpcomingRaces(callApi, signal),
    enabled: person !== undefined,
  });
  return {
    races: query.data,
    /** True while the first answer is on its way and nothing is saved yet. */
    waiting: query.data === undefined && query.fetchStatus === 'fetching',
    /** True when the last try failed: with no saved copy the screen says so, with one it shows a note. */
    failed: query.isError,
    reload: () => query.refetch(),
  };
}
