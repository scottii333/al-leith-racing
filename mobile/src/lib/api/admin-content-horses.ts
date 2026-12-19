import { useQuery } from '@tanstack/react-query';

import { adminContentQuery } from '@/lib/api/admin-content-counts';
import { useContentWrite, type ContentWrite } from '@/lib/api/admin-content-write';
import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { oneOf, record, text, uuid, wholeNumber } from '@/lib/api/read';
import { BRED_IN_CHOICES, checkHorse, NAME_MAX } from '@/lib/data/horse-input';
import type { BredIn } from '@/lib/data/stable-horses';
import { useSession } from '@/lib/session';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/** Where the public horses are managed (contract: backend/docs/content-api.md). */
export const HORSES_PATH = '/admin/content/horses';

/** A public horse as the admin sees it: hidden ones too, with the version the next save must name. */
export type ContentHorse = {
  id: string;
  name: string;
  bredIn?: BredIn;
  hidden: boolean;
  version: number;
};

/**
 * One horse of the answer, or nothing when its shape is wrong, so one bad row never blanks the list.
 * A country we do not know reads as "not set" rather than hiding the horse.
 */
export function readContentHorse(value: unknown): ContentHorse | undefined {
  const row = record(value) ?? {};
  const id = uuid(row.id);
  const name = text(row.name);
  const version = wholeNumber(row.version);
  if (!id || !name || version === undefined || version < 1 || typeof row.hidden !== 'boolean') {
    return undefined;
  }
  return { id, name, bredIn: oneOf(BRED_IN_CHOICES, row.bredIn), hidden: row.hidden, version };
}

/** The horses of an answer, A to Z as our server sends them, or nothing when it is not a list. */
export function readContentHorseList(data: unknown): ContentHorse[] | undefined {
  const items = record(data)?.items;
  if (!Array.isArray(items)) return undefined;
  return items.map(readContentHorse).filter((horse) => horse !== undefined);
}

/** Every public horse, hidden ones included. */
export async function loadContentHorses(call: Call = callApi): Promise<ContentHorse[]> {
  const answer = await call(HORSES_PATH);
  if (!answer.ok) throw new ApiFailure(answer.problem);
  const horses = readContentHorseList(answer.data);
  // An answer of the wrong shape is our server misbehaving, which may pass like a busy server.
  if (!horses) throw new ApiFailure('unavailable');
  return horses;
}

/** The admin's list of public horses, saved under the admin's own label and refreshed after every content change. */
export function useContentHorses() {
  const { key, on } = adminContentQuery(useSession());
  const query = useQuery({
    queryKey: [...key, 'horses'],
    queryFn: () => loadContentHorses(),
    enabled: on,
  });
  return {
    horses: query.data,
    waiting: query.data === undefined && query.fetchStatus === 'fetching',
    failed: query.isError,
    /** Asks again and gives the newest list, or nothing when it could not be read. */
    reload: async (): Promise<ContentHorse[] | undefined> => {
      if (!on) return undefined;
      return (await query.refetch()).data;
    },
  };
}

/** What the admin typed into a horse's boxes. */
export type HorseDraft = { name: string; bredIn: BredIn | undefined };

/** A name without outer and doubled spaces, as our server keeps it. */
export const tidyHorseName = (name: string) => name.trim().replace(/\s+/g, ' ');

/** True when the name is one our server takes: Latin letters and the marks horse names use, 30 at most. */
export function isHorseName(name: string): boolean {
  const tidy = tidyHorseName(name);
  const checked = checkHorse({ name: tidy }, [], new Date().getFullYear());
  return tidy.length <= NAME_MAX && (checked.ok || !checked.problems.includes('name'));
}

/** The boxes as the server takes them: a country left unset is sent as null, so an edit can clear it. */
function horseFields({ name, bredIn }: HorseDraft) {
  return { name: tidyHorseName(name), bredIn: bredIn ?? null };
}

/** Add a horse: `POST /admin/content/horses`. */
export const createHorseRequest = (draft: HorseDraft): ApiRequest => ({ post: horseFields(draft) });

/** Save an edit: the whole horse plus the version it was opened at, so another admin's change is never overwritten. */
export const updateHorseRequest = (draft: HorseDraft, version: number): ApiRequest => ({
  patch: { ...horseFields(draft), expectedVersion: version },
});

/** Hiding is a DELETE; bringing back is a POST with nothing to send. */
export const HIDE_HORSE: ApiRequest = { remove: true };
export const RESTORE_HORSE: ApiRequest = { post: {} };

const horsePath = (horse: Pick<ContentHorse, 'id'>) => `${HORSES_PATH}/${horse.id}`;

/** The four changes the admin can make to a horse; each refreshes every list that shows it. */
export function useHorseActions() {
  const write = useContentWrite();
  return {
    create: (draft: HorseDraft): Promise<ContentWrite> =>
      write(HORSES_PATH, createHorseRequest(draft)),
    update: (horse: ContentHorse, draft: HorseDraft): Promise<ContentWrite> =>
      write(horsePath(horse), updateHorseRequest(draft, horse.version)),
    /** Brings a hidden horse back, or hides a shown one. */
    setHidden: (horse: ContentHorse, hide: boolean): Promise<ContentWrite> =>
      hide
        ? write(horsePath(horse), HIDE_HORSE)
        : write(`${horsePath(horse)}/restore`, RESTORE_HORSE),
  };
}
