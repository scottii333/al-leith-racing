import { useQuery } from '@tanstack/react-query';

import { ApiFailure, type createApiClient } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { record, wholeNumber } from '@/lib/api/read';
import { useSession } from '@/lib/session';

type ApiCall = ReturnType<typeof createApiClient>;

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
 * The number on the bell. It is asked again when the app comes back to the front; until live
 * updates are built, a new notification shows then (decision 0008).
 */
export function useUnreadCount(): number | undefined {
  const session = useSession();
  const person = session?.userId;
  const query = useQuery({
    queryKey: ['notifications', 'unread', person],
    queryFn: () => loadUnreadCount(callApi),
    enabled: person !== undefined,
  });
  return query.data;
}
