import { type QueryClient, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { record, wholeNumber } from '@/lib/api/read';
import { useFeed } from '@/lib/api/updates';
import { type Session, seesAllTrainers, useSession } from '@/lib/session';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/** True for owners and the system admin: our server refuses a trainer, so the app never asks for one. */
export function mayCountUnseen(session: Session | undefined): session is Session {
  return session !== undefined && seesAllTrainers(session);
}

/** The saved count's label: its own, so no code that changes the saved feed lists ever meets a number. */
export function unseenQuery(session: Session | undefined) {
  return {
    key: ['updates-unseen', session?.userId] as const,
    on: mayCountUnseen(session),
  };
}

/** How many updates are new, or nothing when the answer is not a count. */
export function readUnseenCount(data: unknown): number | undefined {
  const count = wholeNumber(record(data)?.count);
  return count !== undefined && count >= 0 ? count : undefined;
}

/** Asks our server how many updates were posted since this person last opened Updates. */
export async function loadUnseenCount(call: Call): Promise<number> {
  const answer = await call('/updates/unseen-count');
  if (!answer.ok) throw new ApiFailure(answer.problem);
  const count = readUnseenCount(answer.data);
  // An answer of the wrong shape is our server misbehaving, which may pass like a busy server.
  if (count === undefined) throw new ApiFailure('unavailable');
  return count;
}

/**
 * The number on the Updates tab, for owners and the admin. It is asked again when the app comes back
 * to the front; until live updates are built, a new update shows then (decision 0008).
 */
export function useUnseenUpdates(): number | undefined {
  const { key, on } = unseenQuery(useSession());
  const query = useQuery({ queryKey: key, queryFn: () => loadUnseenCount(callApi), enabled: on });
  return on ? query.data : undefined;
}

type MarkSeen = { call: Call; client: QueryClient; session: Session | undefined };

/**
 * Tells our server this person has just seen Updates, then clears the number at once. A failure only
 * leaves the number up until the next try, so it is logged, never shown.
 */
export async function markUpdatesSeen({ call, client, session }: MarkSeen): Promise<void> {
  if (!mayCountUnseen(session)) return;
  const answer = await call('/updates/seen', { post: {} });
  if (!answer.ok) {
    console.warn('Could not mark the updates as seen', answer.problem);
    return;
  }
  const { key } = unseenQuery(session);
  // A count asked for before this call could land after it and bring back an old number.
  await client.cancelQueries({ queryKey: key });
  client.setQueryData(key, 0);
}

/**
 * What the open feed needs to mark Updates as seen: the newest update it shows (nothing until it has
 * loaded), and the call itself, which does nothing for a trainer.
 */
export function useUpdatesSeen() {
  const client = useQueryClient();
  const session = useSession();
  const { updates } = useFeed();
  const newest = updates === undefined ? undefined : (updates[0]?.id ?? 'none');
  const markSeen = useCallback(
    () => markUpdatesSeen({ call: callApi, client, session }),
    [client, session],
  );
  return { newest, markSeen };
}
