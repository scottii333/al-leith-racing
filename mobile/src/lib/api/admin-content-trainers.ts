import { useQuery } from '@tanstack/react-query';

import { adminContentQuery } from '@/lib/api/admin-content-counts';
import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { oneOf, record, text, uuid, wholeNumber } from '@/lib/api/read';
import { photoLink } from '@/lib/photo-url';
import { useSession } from '@/lib/session';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/** The three countries a trainer works in, in the order the Team page shows them. */
export const TRAINER_COUNTRIES = ['uae', 'france', 'uk'] as const;
export type TrainerCountry = (typeof TRAINER_COUNTRIES)[number];

/** One trainer of the public Team page as the admin sees it (contract: backend/docs/content-api.md, section 4). */
export type ContentTrainer = {
  id: string;
  fullName: string;
  fullNameAr: string;
  country: TrainerCountry;
  knownFor?: string;
  bioEn?: string;
  bioAr?: string;
  photoUrl?: string;
  photoAltEn?: string;
  photoAltAr?: string;
  /** The horses they train, in order. */
  horseIds: string[];
  hidden: boolean;
  /** Sent back with every change, so a change made by someone else in between is never overwritten. */
  version: number;
};

/** The id from a link, or nothing when it cannot be one, so an id our server would refuse is "not found" here. */
export const trainerIdOf = uuid;

/** One trainer of an answer, or nothing when its shape is wrong, so one bad row never blanks the list. */
export function readTrainer(value: unknown): ContentTrainer | undefined {
  const row = record(value) ?? {};
  const id = trainerIdOf(row.id);
  const fullName = text(row.fullName);
  const fullNameAr = text(row.fullNameAr);
  const country = oneOf(TRAINER_COUNTRIES, row.country);
  const version = wholeNumber(row.version);
  if (!id || !fullName || !fullNameAr || !country || !version || version < 1) return undefined;
  if (typeof row.hidden !== 'boolean' || !Array.isArray(row.horseIds)) return undefined;
  return {
    id,
    fullName,
    fullNameAr,
    country,
    knownFor: text(row.knownFor),
    bioEn: text(row.bioEn),
    bioAr: text(row.bioAr),
    photoUrl: photoLink(row.photoUrl),
    photoAltEn: text(row.photoAltEn),
    photoAltAr: text(row.photoAltAr),
    horseIds: row.horseIds.map(uuid).filter((horseId) => horseId !== undefined),
    hidden: row.hidden,
    version,
  };
}

/** The trainers of a list answer, in the order our server sent them, or nothing when it is not a list. */
export function readTrainerList(data: unknown): ContentTrainer[] | undefined {
  const items = record(data)?.items;
  if (!Array.isArray(items)) return undefined;
  return items.map(readTrainer).filter((trainer) => trainer !== undefined);
}

/** Every trainer, shown and hidden, by country and place (contract: the list is whole, never paged). */
export async function loadContentTrainers(call: Call = callApi): Promise<ContentTrainer[]> {
  const answer = await call('/admin/content/trainers');
  if (!answer.ok) throw new ApiFailure(answer.problem);
  const trainers = readTrainerList(answer.data);
  // An answer of the wrong shape is our server misbehaving, which may pass like a busy server.
  if (!trainers) throw new ApiFailure('unavailable');
  return trainers;
}

/** The admin's Trainers list from our server, saved under the admin's own label and wiped at sign-out. */
export function useContentTrainers() {
  const { key, on } = adminContentQuery(useSession());
  const query = useQuery({
    queryKey: [...key, 'trainers'],
    queryFn: () => loadContentTrainers(),
    enabled: on,
  });
  return {
    trainers: query.data,
    waiting: query.data === undefined && query.fetchStatus === 'fetching',
    failed: query.isError,
    /** Asks again and gives the trainers as they are now, or nothing when that failed. */
    reload: async () => (on ? (await query.refetch()).data : undefined),
  };
}
