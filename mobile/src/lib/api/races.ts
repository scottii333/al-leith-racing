import { useQuery } from '@tanstack/react-query';

import { ApiFailure, type createApiClient } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { record, text, wholeNumber } from '@/lib/api/read';
import { useSession } from '@/lib/session';

/** An upcoming race from our server, with the trainer's account (decision 0063), not a Team page key. */
export type UpcomingRace = {
  key: string;
  trainerId: string;
  trainerName: string;
  horse: string;
  /** The horse's link, for its page; optional, so a race still shows without it. */
  horseSlug?: string;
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

/** The parts every race must have; the rest are optional. */
type RaceCore = Omit<UpcomingRace, 'horseSlug' | 'time' | 'metres' | 'raceClass'>;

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
    horseSlug: text(record(row.horse)?.slug),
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

const RACE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * One race the person may see, or null when it is gone or not theirs: our server answers both with
 * "not found" (R3). A link that is not a race id is not found either, without asking.
 */
export async function loadRace(call: ApiCall, id: string): Promise<UpcomingRace | null> {
  if (!RACE_ID.test(id)) return null;
  const answer = await call(`/race-entries/${id}`);
  if (!answer.ok && answer.problem === 'not-found') return null;
  if (!answer.ok) throw new ApiFailure(answer.problem);
  const race = readRace(answer.data);
  // An answer of the wrong shape is our server misbehaving, which may pass like a busy server.
  if (!race) throw new ApiFailure('unavailable');
  return race;
}

/**
 * One race for its own page. Its saved copy sits under "races", so adding or removing a race
 * refreshes it too, and it is labelled with the person, like the lists (decision 0067).
 */
export function useRace(id: string | undefined) {
  const person = useSession()?.userId;
  const query = useQuery({
    queryKey: ['races', 'one', person, id],
    queryFn: () => loadRace(callApi, id ?? ''),
    enabled: person !== undefined && id !== undefined,
  });
  return {
    /** The race, null when not found, or undefined while nothing is known yet. */
    race: query.data,
    waiting: query.data === undefined && query.fetchStatus === 'fetching',
    failed: query.isError,
    reload: () => query.refetch(),
  };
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
