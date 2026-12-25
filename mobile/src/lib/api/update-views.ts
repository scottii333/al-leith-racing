import { type QueryClient, useQuery, useQueryClient } from '@tanstack/react-query';

import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';
import { accountIdOf } from '@/lib/api/members';
import { callApi } from '@/lib/api/our-api';
import { record, text, uuid } from '@/lib/api/read';
import { photoLink } from '@/lib/photo-url';
import { changeInSaved, type SavedUpdates } from '@/lib/api/saved-updates';
import { feedQuery } from '@/lib/api/updates';
import { stopOlderPage } from '@/lib/api/updates-feed';
import { ownTrainerId, seesAllTrainers, type Session, useSession } from '@/lib/session';

/** Someone who watched an update: an owner or the admin (rule R5), and when they last pressed Play. */
export type Viewer = { id: string; name: string; at: number; photoUrl?: string };

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

const viewsPath = (id: string) => `/updates/${id}/views`;

/** True when this person's Play counts in "Seen by": owners and the admin, never trainers (rule R5). */
export function countsAsViewer(session: Session | undefined): boolean {
  return session !== undefined && seesAllTrainers(session);
}

/**
 * Tells our server that the person pressed Play, and says whether it kept it. A lost call is not
 * worth stopping the video for, and the next Play sends it again; a refused id is never sent.
 */
export async function recordView(id: unknown, call: Call = callApi): Promise<boolean> {
  const update = uuid(id);
  if (!update) return false;
  try {
    return (await call(viewsPath(update), { post: {} })).ok;
  } catch {
    console.warn('Could not record a view of an update');
    return false;
  }
}

/** What a Play does: sent for owners and the admin, then `onSeen` once our server kept it; nothing for anyone else. */
export function playRecorder(
  session: Session | undefined,
  send: (id: string) => Promise<boolean>,
  onSeen: (id: string) => void,
): (id: string) => void {
  return (id) => {
    if (!countsAsViewer(session)) return;
    void send(id).then((kept) => {
      if (kept) onSeen(id);
    });
  };
}

/** A saved list or update with this update marked as watched, so Unseen knows at once without asking again. */
export function markSeen(saved: SavedUpdates, id: string): SavedUpdates {
  return changeInSaved(saved, id, (update) => ({ ...update, seenByMe: true }));
}

/** Marks every saved copy of an update as watched, on whichever page of the feed it is. */
export async function markSeenEverywhere(
  client: QueryClient,
  key: ReturnType<typeof feedQuery>['key'],
  id: string,
): Promise<void> {
  await stopOlderPage(client, key);
  client.setQueriesData<SavedUpdates>({ queryKey: key }, (saved) => markSeen(saved, id));
}

/** Records a Play for owners and the admin, then marks every saved copy of that update as watched. */
export function useRecordView(): (id: string) => void {
  const session = useSession();
  const client = useQueryClient();
  const { key } = feedQuery(session);
  return playRecorder(session, recordView, (id) => void markSeenEverywhere(client, key, id));
}

/** One viewer of the answer, or nothing when its shape is wrong, so one bad row never blanks the list. */
export function readViewer(value: unknown): Viewer | undefined {
  const row = record(value) ?? {};
  const id = accountIdOf(row.id);
  const name = text(row.fullName);
  const at = Date.parse(text(row.lastSeenAt) ?? '');
  if (!id || !name || Number.isNaN(at)) return undefined;
  return { id, name, at, photoUrl: photoLink(row.photoUrl) };
}

/** The viewers of an answer, newest first as sent, or nothing when the answer is not a list. */
export function readViewerList(data: unknown): Viewer[] | undefined {
  const items = record(data)?.items;
  if (!Array.isArray(items)) return undefined;
  return items.map(readViewer).filter((viewer) => viewer !== undefined);
}

/** Who watched one update. Our server answers only the trainer who posted it (rule R5). */
export async function loadViewers(id: string, call: Call = callApi): Promise<Viewer[]> {
  if (!uuid(id)) throw new ApiFailure('not-found');
  const answer = await call(viewsPath(id));
  if (!answer.ok) throw new ApiFailure(answer.problem);
  const viewers = readViewerList(answer.data);
  // An answer of the wrong shape is our server misbehaving, which may pass like a busy server.
  if (!viewers) throw new ApiFailure('unavailable');
  return viewers;
}

/** The update whose viewers are asked for: its id and the trainer account that posted it. */
export type ViewedUpdate = { id: string; trainerId: string };

/** The label every saved viewers list of one person starts with, so pulling the feed down can refresh them all. */
export const viewersListsKey = (person: string | undefined) => ['update-views', person] as const;

/**
 * The saved viewers' label, under the person who asks; `on` when they may see it at all (only the
 * trainer who posted, as our server allows nobody else), `ask` when the update is also on screen.
 */
export function viewersQuery(
  session: Session | undefined,
  update: ViewedUpdate | undefined,
  active = true,
) {
  const id = uuid(update?.id);
  const asker = session ? ownTrainerId(session) : undefined;
  const on = id !== undefined && asker !== undefined && asker === update?.trainerId;
  return { key: [...viewersListsKey(session?.userId), id] as const, id, on, ask: on && active };
}

/** Why asking again cannot help: the update is gone, or our server refuses this person. */
export function viewersDeadEnd(error: unknown): 'gone' | 'refused' | undefined {
  if (!(error instanceof ApiFailure)) return undefined;
  if (error.problem === 'not-found') return 'gone';
  return error.problem === 'refused' ? 'refused' : undefined;
}

/**
 * Who watched an update, newest first. `active` is off while the update is scrolled away, so a long
 * feed only asks for the updates on screen.
 */
export function useViewers(update: ViewedUpdate | undefined, active = true) {
  const { key, id, on, ask } = viewersQuery(useSession(), update, active);
  const query = useQuery({ queryKey: key, queryFn: () => loadViewers(id ?? ''), enabled: ask });
  return {
    /** Whether this person may see who watched at all. */
    allowed: on,
    viewers: query.data,
    /** True while the first answer is on its way and nothing is saved yet. */
    waiting: query.data === undefined && query.fetchStatus === 'fetching',
    /** True when the last try failed: with no saved copy the screen says so, with one it shows a note. */
    failed: query.isError,
    /** Set when "Try again" could never work, so the screen offers none. */
    deadEnd: viewersDeadEnd(query.error),
    reload: async () => {
      if (on) await query.refetch();
    },
  };
}

/** Marks this person's saved viewers lists old, so the ones on screen are asked for again. */
export function useRefreshViewers(): () => Promise<void> {
  const client = useQueryClient();
  const person = useSession()?.userId;
  return () => client.invalidateQueries({ queryKey: viewersListsKey(person) });
}
