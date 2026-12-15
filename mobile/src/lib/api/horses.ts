import { useQuery } from '@tanstack/react-query';

import { ApiFailure, type ApiAnswer, type ApiProblem, type ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { record, text, wholeNumber } from '@/lib/api/read';
import { BRED_IN_CHOICES, isHorseSex, type HorseSex } from '@/lib/data/horse-input';
import type { BredIn } from '@/lib/data/stable-horses';
import { useSession } from '@/lib/session';

/** A horse from our server. Its trainers are accounts (decision 0063), not Team page keys. */
export type ServerHorse = {
  id: string;
  /** Used in links, for example /members/horse/sample-star; our server makes it from the name. */
  key: string;
  name: string;
  bredIn?: BredIn;
  sex?: HorseSex;
  foaled?: number;
  trainers: { id: string; name: string }[];
};

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

// The key goes into a link inside the app, so only the shape our server makes is accepted.
const LINK_KEY = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const linkKey = (value: unknown) => {
  const key = text(value);
  return key && LINK_KEY.test(key) ? key : undefined;
};
const bredIn = (value: unknown) => BRED_IN_CHOICES.find((code) => code === value);
const sex = (value: unknown) =>
  typeof value === 'string' && isHorseSex(value) ? value : undefined;

function readTrainer(value: unknown): ServerHorse['trainers'][number] | undefined {
  const row = record(value);
  const id = text(row?.id);
  const name = text(row?.fullName);
  return id && name ? { id, name } : undefined;
}

/** One horse of the answer, or nothing when its shape is wrong, so one bad row never blanks the list. */
export function readHorse(value: unknown): ServerHorse | undefined {
  const row = record(value) ?? {};
  const id = text(row.id);
  const key = linkKey(row.slug);
  const name = text(row.name);
  if (!id || !key || !name) return undefined;
  const trainers = Array.isArray(row.trainers) ? row.trainers.map(readTrainer) : [];
  return {
    id,
    key,
    name,
    bredIn: bredIn(row.bredIn),
    sex: sex(row.sex),
    foaled: wholeNumber(row.foaledYear),
    trainers: trainers.filter((trainer) => trainer !== undefined),
  };
}

/** The horses of an answer, or nothing when the answer is not a list. */
export function readHorseList(data: unknown): ServerHorse[] | undefined {
  const items = record(data)?.items;
  if (!Array.isArray(items)) return undefined;
  return items.map(readHorse).filter((horse) => horse !== undefined);
}

/** Every horse the person may see. Our server shows a trainer only their own (R3). */
export async function loadHorses(call: Call = callApi): Promise<ServerHorse[]> {
  const answer = await call('/horses');
  if (!answer.ok) throw new ApiFailure(answer.problem);
  const horses = readHorseList(answer.data);
  // An answer of the wrong shape is our server misbehaving, which may pass like a busy server.
  if (!horses) throw new ApiFailure('unavailable');
  return horses;
}

/** The horses from our server. The saved copy is labelled with the person, so it is never shown to someone else. */
export function useHorses() {
  const person = useSession()?.userId;
  const query = useQuery({
    queryKey: ['horses', person],
    queryFn: () => loadHorses(),
    enabled: person !== undefined,
  });
  return {
    horses: query.data,
    /** True while the first answer is on its way and nothing is saved yet. */
    waiting: query.data === undefined && query.fetchStatus === 'fetching',
    /** True when the last try failed: with no saved copy the screen says so, with one it shows a note. */
    failed: query.isError,
    reload: () => query.refetch(),
  };
}

/** What a trainer adds, already checked by the form (rule R9). */
export type NewHorse = { name: string; bredIn?: BredIn; sex?: HorseSex; foaled?: number };

/** How Add a horse ended, in words the form turns into a message. */
export type AddHorseResult =
  'added' | 'duplicate' | 'signed-out' | 'refused' | 'network' | 'unavailable';

function addResultFor(problem: ApiProblem): AddHorseResult {
  switch (problem) {
    case 'conflict':
      return 'duplicate';
    case 'signed-out':
      return 'signed-out';
    case 'network':
    case 'no-pass':
      return 'network';
    case 'unavailable':
      return 'unavailable';
    default:
      return 'refused';
  }
}

/**
 * Asks our server to add a horse for the signed-in trainer. The server checks the rules again and
 * always links the horse to the caller's own account, never to one the app names.
 */
export async function addHorse(horse: NewHorse, call: Call = callApi): Promise<AddHorseResult> {
  const { name, bredIn: country, sex: horseSex, foaled } = horse;
  const answer = await call('/horses', {
    post: { name, bredIn: country, sex: horseSex, foaledYear: foaled },
  });
  return answer.ok ? 'added' : addResultFor(answer.problem);
}
