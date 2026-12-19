import { type InfiniteData, useInfiniteQuery } from '@tanstack/react-query';

import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';
import { ACCOUNT_ROLES, accountIdOf } from '@/lib/api/members';
import { callApi } from '@/lib/api/our-api';
import { record, text, uuid } from '@/lib/api/read';
import type { Person } from '@/lib/person';
import { photoLink } from '@/lib/photo-url';
import { type Session, useSession } from '@/lib/session';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/** Someone who likes an update, with a name and role, as our server lists them (rule R6). */
export type Liker = Required<Pick<Person, 'id' | 'name' | 'role'>> & Pick<Person, 'photoUrl'>;

/** One page of likers, newest first, and where the next page starts, or null on the last page. */
export type LikersPage = { likers: Liker[]; next: string | null };

/** People per page: enough to fill a sheet, and well under our server's limit of 50. */
export const LIKERS_PER_PAGE = 30;

const role = (value: unknown) => ACCOUNT_ROLES.find((known) => known === value);

/** One liker of the answer, or nothing when its shape is wrong, so one bad row never blanks the list. */
export function readLiker(value: unknown): Liker | undefined {
  const row = record(value) ?? {};
  const id = accountIdOf(row.id);
  const name = text(row.fullName);
  const likerRole = role(row.role);
  if (!id || !name || !likerRole) return undefined;
  return { id, name, role: likerRole, photoUrl: photoLink(row.photoUrl) };
}

/** A page of the answer, or nothing when it is not a list with its next cursor. */
export function readLikersPage(data: unknown): LikersPage | undefined {
  const page = record(data);
  if (!page || !Array.isArray(page.items)) return undefined;
  const next = page.next === null ? null : text(page.next);
  if (next === undefined) return undefined;
  return { likers: page.items.map(readLiker).filter((liker) => liker !== undefined), next };
}

/** Who liked one update, one page at a time. Anyone who may see the update may see who liked it (R6). */
export async function loadLikers(
  id: string,
  after: string | null,
  call: Call = callApi,
): Promise<LikersPage> {
  if (!uuid(id)) throw new ApiFailure('not-found');
  const cursor = after ? `&after=${encodeURIComponent(after)}` : '';
  const answer = await call(`/updates/${id}/likes?limit=${LIKERS_PER_PAGE}${cursor}`);
  if (!answer.ok) throw new ApiFailure(answer.problem);
  const page = readLikersPage(answer.data);
  // An answer of the wrong shape is our server misbehaving, which may pass like a busy server.
  if (!page) throw new ApiFailure('unavailable');
  return page;
}

/** The label every saved likers list of one person starts with, so a like or a refresh can renew them. */
export const likersListsKey = (person: string | undefined) => ['update-likers', person] as const;

/** The saved likers' label for one update, under the person who asks, and whether it may be asked at all. */
export function likersQuery(session: Session | undefined, updateId: string | undefined) {
  const id = uuid(updateId);
  return {
    key: [...likersListsKey(session?.userId), id] as const,
    id,
    on: id !== undefined && session !== undefined,
  };
}

/** Every liker of the pages loaded so far, in order, with nobody twice if a page shifted. */
export function likersOf(data: InfiniteData<LikersPage> | undefined): Liker[] | undefined {
  if (!data) return undefined;
  const seen = new Set<string>();
  return data.pages
    .flatMap((page) => page.likers)
    .filter((liker) => {
      if (seen.has(liker.id)) return false;
      seen.add(liker.id);
      return true;
    });
}

/** Why asking again cannot help: the update is gone, or our server refuses this person. */
export function likersDeadEnd(error: unknown): 'gone' | 'refused' | undefined {
  if (!(error instanceof ApiFailure)) return undefined;
  if (error.problem === 'not-found') return 'gone';
  return error.problem === 'refused' ? 'refused' : undefined;
}

/** Who liked an update, newest first, with the next page loaded when the list nears its end. */
export function useLikers(updateId: string | undefined) {
  const { key, id, on } = likersQuery(useSession(), updateId);
  const query = useInfiniteQuery({
    queryKey: key,
    queryFn: ({ pageParam }) => loadLikers(id ?? '', pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next,
    enabled: on,
  });
  return {
    likers: likersOf(query.data),
    /** True while the first page is on its way and nothing is saved yet. */
    waiting: query.data === undefined && query.fetchStatus === 'fetching',
    failed: query.isError,
    deadEnd: likersDeadEnd(query.error),
    reload: async () => {
      if (on) await query.refetch();
    },
    loadMore: () => {
      if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
    },
  };
}
