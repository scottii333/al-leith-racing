import { useQuery, useQueryClient } from '@tanstack/react-query';

import type { ApiAnswer, ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { loadUpcomingRaces } from '@/lib/api/races';
import { saveProblemFor, type SaveProblem } from '@/lib/api/save-problem';
import type { CheckedRace } from '@/lib/data/trainer-races';
import { ownTrainerId, type Session, useSession } from '@/lib/session';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/** A race in our server's words, as `POST /race-entries` takes it. */
export type RaceEntry = {
  horseId: string;
  raceName: string;
  racecourse: string;
  raceDate: string;
  startTime?: string;
  metres?: number;
  raceClass?: string;
};

/** A checked race in our server's words. */
export function toRaceEntry(race: CheckedRace): RaceEntry {
  return {
    horseId: race.horseId,
    raceName: race.race,
    racecourse: race.racecourse,
    raceDate: race.date,
    startTime: race.time,
    metres: race.metres,
    raceClass: race.raceClass,
  };
}

/** The saved copy's label and whether to ask at all: only a trainer asks, and the label is their own account. */
export function ownRacesQuery(session: Session | undefined) {
  const trainer = session ? ownTrainerId(session) : undefined;
  return { key: ['races', 'own', trainer] as const, on: trainer !== undefined };
}

/**
 * A trainer's own races from today on, soonest first, from our server (rule R3). Off for owners and
 * the admin, whose Races use `useUpcomingRaces`.
 */
export function useOwnRaces() {
  const { key, on } = ownRacesQuery(useSession());
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => loadUpcomingRaces(callApi, signal),
    enabled: on,
  });
  return {
    races: query.data,
    /** True while the first answer is on its way and nothing is saved yet. */
    waiting: query.data === undefined && query.fetchStatus === 'fetching',
    /** True when the last try failed: with no saved copy the screen says so, with one it shows a note. */
    failed: query.isError,
    // Off for owners and the admin, so a stray call never loads every race under no one's label.
    reload: async () => {
      if (on) await query.refetch();
    },
  };
}

/** How Add a race ended, in words the form turns into a message. */
export type AddRaceResult = 'added' | 'duplicate' | 'horse-not-found' | SaveProblem;

/**
 * Asks our server to add a race for the signed-in trainer. The server checks every box again and
 * that the horse is the caller's own (rule R7).
 */
export async function addRace(entry: RaceEntry, call: Call = callApi): Promise<AddRaceResult> {
  const answer = await call('/race-entries', { post: entry });
  if (answer.ok) return 'added';
  // The same horse, day and race name is refused once it is kept (rule R7).
  if (answer.problem === 'conflict') return 'duplicate';
  if (answer.problem === 'not-found') return 'horse-not-found';
  return saveProblemFor(answer.problem);
}

/** The answers after which our server may hold the race: saved, or kept by a try whose answer was lost. */
const MAY_BE_KEPT: readonly AddRaceResult[] = ['added', 'duplicate', 'network', 'unavailable'];

/** The saved lists that may be old after Add: the races when the race may be kept, the horses when our server does not know the horse. */
export function listsToRefresh(result: AddRaceResult): readonly ('races' | 'horses')[] {
  if (MAY_BE_KEPT.includes(result)) return ['races'];
  return result === 'horse-not-found' ? ['horses'] : [];
}

/** Add a race, then ask again for the lists it may have changed, so they show what our server keeps. */
export function useAddRace() {
  const client = useQueryClient();
  return async (entry: RaceEntry): Promise<AddRaceResult> => {
    const result = await addRace(entry);
    listsToRefresh(result).forEach((list) => {
      void client.invalidateQueries({ queryKey: [list] });
    });
    return result;
  };
}

/** How Edit race ended, in words the form turns into a message. */
export type EditRaceResult = 'saved' | 'duplicate' | 'horse-not-found' | SaveProblem;

/**
 * Asks our server to change one of the trainer's own races; the whole race is sent, so a box left
 * empty clears it. The server checks every box again and that the race and horse are the caller's own.
 */
export async function editRace(
  id: string,
  entry: RaceEntry,
  call: Call = callApi,
): Promise<EditRaceResult> {
  const answer = await call(`/race-entries/${encodeURIComponent(id)}`, { patch: entry });
  if (answer.ok) return 'saved';
  if (answer.problem === 'conflict') return 'duplicate';
  // Our server says "not found" for a horse that is not theirs and for a race removed meanwhile; both mean choose again.
  if (answer.problem === 'not-found') return 'horse-not-found';
  return saveProblemFor(answer.problem);
}

/** Edit a race, then ask again for the races (and the horses when one was not found), as after Add. */
export function useEditRace() {
  const client = useQueryClient();
  return async (id: string, entry: RaceEntry): Promise<EditRaceResult> => {
    const result = await editRace(id, entry);
    const lists = result === 'horse-not-found' ? ['races', 'horses'] : ['races'];
    if (result !== 'signed-out') {
      lists.forEach((list) => void client.invalidateQueries({ queryKey: [list] }));
    }
    return result;
  };
}
