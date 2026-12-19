import { useQuery } from '@tanstack/react-query';

import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';
import { accountIdOf } from '@/lib/api/members';
import { callApi } from '@/lib/api/our-api';
import { record, text } from '@/lib/api/read';
import { photoLink } from '@/lib/photo-url';
import { seesAllTrainers, type Session, useSession } from '@/lib/session';

/** A trainer who signs in to the app: their account (decision 0063), never a Team page trainer. */
export type TrainerAccount = { id: string; name: string; photoUrl?: string };

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/** One trainer of the answer, or nothing when its shape is wrong, so one bad row never blanks the list. */
export function readTrainerAccount(value: unknown): TrainerAccount | undefined {
  const row = record(value) ?? {};
  const id = accountIdOf(row.id);
  const name = text(row.fullName);
  return id && name ? { id, name, photoUrl: photoLink(row.photoUrl) } : undefined;
}

/** The trainers of an answer, or nothing when the answer is not a list. */
export function readTrainerAccountList(data: unknown): TrainerAccount[] | undefined {
  const items = record(data)?.items;
  if (!Array.isArray(items)) return undefined;
  return items.map(readTrainerAccount).filter((trainer) => trainer !== undefined);
}

/** Every trainer account, A to Z. Our server answers only owners and the admin (rule R3). */
export async function loadTrainerAccounts(call: Call = callApi): Promise<TrainerAccount[]> {
  const answer = await call('/trainer-accounts');
  if (!answer.ok) throw new ApiFailure(answer.problem);
  const trainers = readTrainerAccountList(answer.data);
  // An answer of the wrong shape is our server misbehaving, which may pass like a busy server.
  if (!trainers) throw new ApiFailure('unavailable');
  return trainers;
}

/** The saved list's label and whether to ask at all: owners and the admin ask, a trainer never does. */
export function trainerAccountsQuery(session: Session | undefined) {
  const person = session && seesAllTrainers(session) ? session.userId : undefined;
  return { key: ['trainer-accounts', person] as const, on: person !== undefined };
}

/** The trainer accounts from our server, for the Trainers row, the Trainers tab and their profiles. */
export function useTrainerAccounts() {
  const { key, on } = trainerAccountsQuery(useSession());
  const query = useQuery({ queryKey: key, queryFn: () => loadTrainerAccounts(), enabled: on });
  return {
    trainers: query.data,
    /** True while the first answer is on its way and nothing is saved yet. */
    waiting: query.data === undefined && query.fetchStatus === 'fetching',
    /** True when the last try failed: with no saved copy the screen says so, with one it shows a note. */
    failed: query.isError,
    reload: async () => {
      if (on) await query.refetch();
    },
  };
}
