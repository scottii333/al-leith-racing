import { useQuery } from '@tanstack/react-query';

import { adminContentQuery } from '@/lib/api/admin-content-counts';
import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { record, text, uuid } from '@/lib/api/read';
import { useSession } from '@/lib/session';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/** The part of a team trainer a horse's row needs: their name and which horses they train. */
export type HorseTrainer = { id: string; fullName: string; hidden: boolean; horseIds: string[] };

/** One trainer of the answer, or nothing when its shape is wrong. */
export function readHorseTrainer(value: unknown): HorseTrainer | undefined {
  const row = record(value) ?? {};
  const id = uuid(row.id);
  const fullName = text(row.fullName);
  if (!id || !fullName || typeof row.hidden !== 'boolean' || !Array.isArray(row.horseIds)) {
    return undefined;
  }
  return {
    id,
    fullName,
    hidden: row.hidden,
    horseIds: row.horseIds.map(uuid).filter((horseId) => horseId !== undefined),
  };
}

/** Every trainer of the team, in the order our server sends them (country, then position). */
export async function loadHorseTrainers(call: Call = callApi): Promise<HorseTrainer[]> {
  const answer = await call('/admin/content/trainers');
  if (!answer.ok) throw new ApiFailure(answer.problem);
  const items = record(answer.data)?.items;
  if (!Array.isArray(items)) throw new ApiFailure('unavailable');
  return items.map(readHorseTrainer).filter((trainer) => trainer !== undefined);
}

/** The names of the shown trainers who train this horse, in team order. */
export function trainerNamesOf(horseId: string, trainers: readonly HorseTrainer[]): string[] {
  return trainers
    .filter((trainer) => !trainer.hidden && trainer.horseIds.includes(horseId))
    .map((trainer) => trainer.fullName);
}

/**
 * The team's trainers, only to name each horse's trainers. A horse's trainers are changed in the
 * trainer's own editor, so when this cannot load the horses still show, without trainers.
 */
export function useHorseTrainers() {
  const { key, on } = adminContentQuery(useSession());
  const query = useQuery({
    queryKey: [...key, 'horse-trainers'],
    queryFn: () => loadHorseTrainers(),
    enabled: on,
  });
  return query.data;
}
