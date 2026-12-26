import { type QueryClient, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { ApiFailure, type createApiClient } from '@/lib/api/client';
import { noticesKey, type ServerNotice, unreadKey } from '@/lib/api/notifications';
import { callApi } from '@/lib/api/our-api';
import { record, wholeNumber } from '@/lib/api/read';
import { useSession } from '@/lib/session';

type ApiCall = ReturnType<typeof createApiClient>;

/** A count asked this recently is not asked again by a quick return to the screen. */
const COUNT_FRESH_MS = 5_000;

/** How many notifications are unread, or nothing when the answer is not a count. */
export function readUnreadCount(data: unknown): number | undefined {
  const count = wholeNumber(record(data)?.count);
  return count !== undefined && count >= 0 ? count : undefined;
}

/** Asks our server how many of the signed-in person's notifications are unread. */
export async function loadUnreadCount(call: ApiCall): Promise<number> {
  const answer = await call('/notifications/unread-count');
  if (!answer.ok) throw new ApiFailure(answer.problem);
  const count = readUnreadCount(answer.data);
  // An answer of the wrong shape is our server misbehaving, which may pass like a busy server.
  if (count === undefined) throw new ApiFailure('unavailable');
  return count;
}

/**
 * The number on the bell. It is asked again when the app comes back to the front, when the bell's
 * screen comes into view or is pulled down; until live updates are built, a new notice shows then (decision 0008).
 */
export function useUnreadCount(): number | undefined {
  const person = useSession()?.userId;
  const query = useQuery({
    queryKey: unreadKey(person),
    queryFn: () => loadUnreadCount(callApi),
    enabled: person !== undefined,
    staleTime: COUNT_FRESH_MS,
  });
  return query.data;
}

/**
 * Asks for the bell's number again: `ifStale` skips a number that is only moments old, `now` always
 * asks (a pull down). Neither ever fails the screen.
 */
export function useRefreshUnread() {
  const client = useQueryClient();
  const person = useSession()?.userId;
  const ifStale = useCallback(
    // A request already on its way is kept, not cancelled and started again.
    () =>
      client.refetchQueries({ queryKey: unreadKey(person), stale: true }, { cancelRefetch: false }),
    [client, person],
  );
  const now = useCallback(
    () => client.refetchQueries({ queryKey: unreadKey(person) }, { cancelRefetch: false }),
    [client, person],
  );
  return { ifStale, now };
}

/** Marks the bell's number and the list old, so the ones on screen are asked for again at once. */
export const refreshNotices = (client: QueryClient) =>
  client.invalidateQueries({ queryKey: ['notifications'] });

/** Tells our server every notification has been seen. */
export async function markAllRead(call: ApiCall): Promise<boolean> {
  const answer = await call('/notifications/read-all', { post: {} });
  return answer.ok;
}

/**
 * Marks everything read once the list has been shown, so the bell's number goes away at once. The
 * list keeps its New rows for this visit; a failure is tried again with the next answer or visit.
 */
export function useMarkAllRead() {
  const client = useQueryClient();
  const person = useSession()?.userId;
  return useCallback(async () => {
    if (!(await markAllRead(callApi))) return;
    // A count asked for before this call could land after it and bring back an old number.
    await client.cancelQueries({ queryKey: unreadKey(person) });
    client.setQueryData(unreadKey(person), 0);
    client.setQueryData<ServerNotice[]>(noticesKey(person), (notices) =>
      notices?.map((notice) => ({ ...notice, unread: false })),
    );
    // Our server marks every unread one, so a notice that arrived meanwhile is asked for and shown.
    void client.invalidateQueries({ queryKey: noticesKey(person) });
  }, [client, person]);
}
