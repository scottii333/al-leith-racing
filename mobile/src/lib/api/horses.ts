import { useQuery, useQueryClient } from '@tanstack/react-query';

import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { oneOf, record, text, wholeNumber } from '@/lib/api/read';
import { saveProblemFor, type SaveProblem } from '@/lib/api/save-problem';
import {
  BRED_IN_CHOICES,
  BREED_CHOICES,
  type CheckedHorse,
  type HorseBreed,
  isHorseSex,
  type HorseSex,
} from '@/lib/data/horse-input';
import { photoLink } from '@/lib/photo-url';
import { type BredIn, type StableHorse, winsOfHorse } from '@/lib/data/stable-horses';
import type { Win } from '@/lib/data/wins';
import { ownTrainerId, type Session, useSession } from '@/lib/session';

/** A horse from our server. Its trainers are accounts (decision 0063), not Team page keys. */
export type ServerHorse = {
  id: string;
  /** Used in links, for example /members/horse/sample-star; our server makes it from the name. */
  key: string;
  name: string;
  bredIn?: BredIn;
  sex?: HorseSex;
  foaled?: number;
  breed?: HorseBreed;
  colour?: string;
  sire?: string;
  dam?: string;
  /** The account that added the horse: only that trainer edits or removes it (rule R9). */
  addedBy?: string;
  /** A 1-hour link to the horse's photo; nothing when it has none. */
  photoUrl?: string;
  trainers: { id: string; name: string; photoUrl?: string }[];
};

/** The saved lists that show a horse's name or what hangs on it, so they are asked again after Edit or Remove. */
export const LISTS_OF_A_HORSE = ['horses', 'races', 'updates'] as const;

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

// The key goes into a link inside the app, so only the shape our server makes is accepted.
const LINK_KEY = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const linkKey = (value: unknown) => {
  const key = text(value);
  return key && LINK_KEY.test(key) ? key : undefined;
};
const bredIn = (value: unknown) => BRED_IN_CHOICES.find((code) => code === value);
const breed = (value: unknown) => oneOf(BREED_CHOICES, value);
const sex = (value: unknown) =>
  typeof value === 'string' && isHorseSex(value) ? value : undefined;

function readTrainer(value: unknown): ServerHorse['trainers'][number] | undefined {
  const row = record(value);
  const id = text(row?.id);
  const name = text(row?.fullName);
  return id && name ? { id, name, photoUrl: photoLink(row?.photoUrl) } : undefined;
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
    breed: breed(row.breed),
    colour: text(row.colour),
    sire: text(row.sire),
    dam: text(row.dam),
    addedBy: text(row.addedBy),
    photoUrl: photoLink(row.photoUrl),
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

/**
 * A server horse in the shape the horse cards and the horse page draw. Its wins and photo come from
 * the app's wins list by name, until our server keeps wins per horse.
 */
export function toStableHorse(horse: ServerHorse, wins?: readonly Win[]): StableHorse {
  return {
    id: horse.id,
    key: horse.key,
    name: horse.name,
    bredIn: horse.bredIn,
    trainers: [],
    accounts: horse.trainers,
    photoUrl: horse.photoUrl,
    details: {
      sex: horse.sex,
      foaled: horse.foaled,
      breed: horse.breed,
      colour: horse.colour,
      sire: horse.sire,
      dam: horse.dam,
    },
    wins: winsOfHorse(horse.name, wins),
  };
}

/** A list of server horses in the cards' shape; an empty list while nothing is loaded. */
export function toStableHorses(horses: readonly ServerHorse[] | undefined): StableHorse[] {
  return (horses ?? []).map((horse) => toStableHorse(horse));
}

/** The saved copy's label and whether to ask at all: only a trainer asks, and the label is their own account. */
export function ownHorsesQuery(session: Session | undefined) {
  const trainer = session ? ownTrainerId(session) : undefined;
  return { key: ['horses', trainer] as const, on: trainer !== undefined };
}

/**
 * Everyone signed in asks, under their own account's label. Our server answers a trainer with their
 * own horses and owners and the admin with every horse (rule R3), so a trainer shares one saved copy.
 */
export function horsesQuery(session: Session | undefined) {
  const person = session?.userId;
  return { key: ['horses', person] as const, on: person !== undefined };
}

function useHorseList({ key, on }: { key: readonly unknown[]; on: boolean }) {
  const query = useQuery({ queryKey: key, queryFn: () => loadHorses(), enabled: on });
  return {
    horses: query.data,
    /** True while the first answer is on its way and nothing is saved yet. */
    waiting: query.data === undefined && query.fetchStatus === 'fetching',
    /** True when the last try failed: with no saved copy the screen says so, with one it shows a note. */
    failed: query.isError,
    // Off when nobody may ask, so a stray call never loads horses under no one's label.
    reload: async () => {
      if (on) await query.refetch();
    },
  };
}

/** A trainer's own horses from our server; off for owners and the admin. */
export function useOwnHorses() {
  return useHorseList(ownHorsesQuery(useSession()));
}

/** The horses the signed-in person may see, from our server. */
export function useHorses() {
  return useHorseList(horsesQuery(useSession()));
}

/**
 * A horse as our server takes it, for Add and for Edit: the year foaled goes by its server name. A
 * blank box is left out, and our server clears what a whole-horse Edit leaves out.
 */
export function horseBody(horse: CheckedHorse) {
  const { name, bredIn: country, sex: horseSex, breed: horseBreed } = horse;
  const { colour, sire, dam } = horse;
  return {
    name,
    bredIn: country,
    sex: horseSex,
    foaledYear: horse.foaled,
    breed: horseBreed,
    colour,
    sire,
    dam,
  };
}

/** How Add a horse ended, in words the form turns into a message. */
export type AddHorseResult = 'added' | 'duplicate' | SaveProblem;

/**
 * Asks our server to add a horse for the signed-in trainer, and gives the new horse's id so a chosen
 * photo can follow. The server checks the rules again and always links the horse to the caller's own
 * account, never to one the app names.
 */
export async function addHorseWithId(
  horse: CheckedHorse,
  call: Call = callApi,
): Promise<{ result: AddHorseResult; id?: string }> {
  const answer = await call('/horses', { post: horseBody(horse) });
  if (answer.ok) return { result: 'added', id: readHorse(answer.data)?.id };
  // Our server refuses a name already in the stable, whoever trains that horse (rule R9).
  return { result: answer.problem === 'conflict' ? 'duplicate' : saveProblemFor(answer.problem) };
}

/** Adds a horse and says only how it ended. */
export async function addHorse(horse: CheckedHorse, call: Call = callApi): Promise<AddHorseResult> {
  return (await addHorseWithId(horse, call)).result;
}

/**
 * True when the list must be asked again after Add. "Already in the stable" counts too: an earlier
 * try may have saved the horse while its answer was lost on the way back.
 */
export function refreshesHorses(result: AddHorseResult): boolean {
  return result === 'added' || result === 'duplicate';
}

/** Add a horse, then ask for the list again, so the new horse shows as our server keeps it. */
export function useAddHorse() {
  const client = useQueryClient();
  return async (horse: CheckedHorse): Promise<{ result: AddHorseResult; id?: string }> => {
    const added = await addHorseWithId(horse);
    if (refreshesHorses(added.result)) void client.invalidateQueries({ queryKey: ['horses'] });
    return added;
  };
}
