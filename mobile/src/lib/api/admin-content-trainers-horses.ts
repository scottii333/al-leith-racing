import { useQuery } from '@tanstack/react-query';

import { adminContentQuery } from '@/lib/api/admin-content-counts';
import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { record, text, uuid } from '@/lib/api/read';
import { useSession } from '@/lib/session';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/** A public horse a trainer can be given: its name and the country it was bred in. */
export type PickableHorse = { id: string; name: string; bredIn?: string };

/** The horses a trainer can be given: the shown ones only, in the order our server sent them (A to Z). */
export function readPickableHorses(data: unknown): PickableHorse[] | undefined {
  const items = record(data)?.items;
  if (!Array.isArray(items)) return undefined;
  return items.flatMap((item) => {
    const row = record(item) ?? {};
    const id = uuid(row.id);
    const name = text(row.name);
    if (!id || !name || row.hidden !== false) return [];
    return [{ id, name, bredIn: text(row.bredIn) }];
  });
}

/** Every public horse, for the trainer's horse picker. */
export async function loadPickableHorses(call: Call = callApi): Promise<PickableHorse[]> {
  const answer = await call('/admin/content/horses');
  if (!answer.ok) throw new ApiFailure(answer.problem);
  const horses = readPickableHorses(answer.data);
  if (!horses) throw new ApiFailure('unavailable');
  return horses;
}

/** The horses for the picker, saved under the admin's own label; asked only when the picker is opened. */
export function usePickableHorses(enabled: boolean) {
  const { key, on } = adminContentQuery(useSession());
  const query = useQuery({
    queryKey: [...key, 'trainer-horses'],
    queryFn: () => loadPickableHorses(),
    enabled: on && enabled,
  });
  return {
    horses: query.data,
    waiting: query.data === undefined && query.fetchStatus === 'fetching',
    failed: query.isError,
    reload: async () => {
      await query.refetch();
    },
  };
}
