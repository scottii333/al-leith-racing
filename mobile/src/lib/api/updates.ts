import { useQuery, useQueryClient } from '@tanstack/react-query';

import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';
import { accountIdOf } from '@/lib/api/members';
import { callApi } from '@/lib/api/our-api';
import { oneOf, record, text, uuid, wholeNumber } from '@/lib/api/read';
import { photoLink } from '@/lib/photo-url';
import { FEELINGS, type Feeling } from '@/lib/data/update-feelings';
import { type Session, useSession } from '@/lib/session';

/** One photo or video of an update: its link, and a video's still, come from our server. */
type ServerMedia = {
  /** Our server's name for this file; an edit sends it to keep the file. */
  id: string;
  kind: 'photo' | 'video';
  /** Nothing when our server could not give a link: the file cannot be shown, but an edit still keeps it. */
  url?: string;
  posterUrl?: string;
  seconds?: number;
};

/** A trainer's update from our server. Its trainer is an account (decision 0063), not a Team page key. */
export type ServerUpdate = {
  id: string;
  /** When it was posted, as an ISO date and time. */
  createdAt: string;
  trainer: { id: string; name: string; photoUrl?: string };
  /** The horse's name; an update may be about no horse (decision 0085). */
  horse?: string;
  /** The horse's id, which an edit sends back. */
  horseId?: string;
  /** When the trainer last changed it, as an ISO date and time; nothing while it was never edited. */
  editedAt?: string;
  /** The trainer's words, when there are any. */
  description?: string;
  /** How the trainer felt, one of our eight. */
  feeling?: Feeling;
  /** How many members like it, and whether the signed-in person does. */
  likeCount: number;
  /** Kept for the comments step, which moves them to our server next. */
  commentCount: number;
  likedByMe: boolean;
  /** True once this person's Play is kept on our server; drives the owners' Unseen filter. */
  seenByMe: boolean;
  /** Every photo and video the update holds, in their order, also one that cannot be shown now. */
  media: ServerMedia[];
};

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/** One page is enough for now: our server's largest page, newest first. */
export const UPDATES_PAGE_SIZE = 50;

/** An update id from a link, or nothing when it cannot be one, so an id our server would refuse is "not found" without asking. */
export const updateIdOf = uuid;

// A video or a still plays from the internet, so only a secure link is used.
const secureLink = (value: unknown) => {
  const link = text(value);
  return link?.startsWith('https://') ? link : undefined;
};

const count = (value: unknown) => {
  const number = wholeNumber(value);
  return number !== undefined && number >= 0 ? number : 0;
};

const date = (value: unknown) => {
  const written = text(value);
  return written && !Number.isNaN(Date.parse(written)) ? written : undefined;
};

/** One photo or video, also without a link: leaving it out here would make the next edit take it away. */
function readOneMedia(value: unknown): (ServerMedia & { position: number }) | undefined {
  const row = record(value) ?? {};
  const kind = oneOf(['photo', 'video'] as const, row.kind);
  const id = text(row.id);
  if (!kind || !id) return undefined;
  return {
    id,
    kind,
    url: secureLink(row.url),
    posterUrl: secureLink(row.posterUrl),
    seconds: wholeNumber(row.seconds),
    position: wholeNumber(row.position) ?? 0,
  };
}

function readMedia(value: unknown): ServerMedia[] {
  if (!Array.isArray(value)) return [];
  return value
    .map(readOneMedia)
    .filter((file) => file !== undefined)
    .sort((a, b) => a.position - b.position)
    .map(({ id, kind, url, posterUrl, seconds }) => ({ id, kind, url, posterUrl, seconds }));
}

function readTrainer(value: unknown): ServerUpdate['trainer'] | undefined {
  const row = record(value) ?? {};
  const id = accountIdOf(row.id);
  const name = text(row.fullName);
  return id && name ? { id, name, photoUrl: photoLink(row.photoUrl) } : undefined;
}

const horseName = (value: unknown) => text(record(value)?.name);

/** One update of the answer, or nothing when its shape is wrong, so one bad row never blanks the feed. */
export function readUpdate(value: unknown): ServerUpdate | undefined {
  const row = record(value) ?? {};
  const id = updateIdOf(row.id);
  const createdAt = date(row.createdAt);
  const trainer = readTrainer(row.trainer);
  if (!id || !createdAt || !trainer) return undefined;
  return {
    id,
    createdAt,
    editedAt: date(row.editedAt),
    trainer,
    horse: horseName(row.horse),
    horseId: text(record(row.horse)?.id),
    description: text(row.description),
    feeling: oneOf(FEELINGS, row.feeling),
    likeCount: count(row.likeCount),
    commentCount: count(row.commentCount),
    likedByMe: row.likedByMe === true,
    seenByMe: row.seenByMe === true,
    media: readMedia(row.media),
  };
}

/** The updates of a page, or nothing when the answer is not a page. */
export function readUpdatePage(data: unknown): ServerUpdate[] | undefined {
  const items = record(data)?.items;
  if (!Array.isArray(items)) return undefined;
  return items.map(readUpdate).filter((update) => update !== undefined);
}

async function loadPage(path: string, call: Call): Promise<ServerUpdate[]> {
  const answer = await call(path);
  if (!answer.ok) throw new ApiFailure(answer.problem);
  const updates = readUpdatePage(answer.data);
  // An answer of the wrong shape is our server misbehaving, which may pass like a busy server.
  if (!updates) throw new ApiFailure('unavailable');
  return updates;
}

/** The newest updates the person may see. Our server shows a trainer only their own (R3). */
export function loadFeed(call: Call = callApi): Promise<ServerUpdate[]> {
  return loadPage(`/updates?limit=${UPDATES_PAGE_SIZE}`, call);
}

/**
 * One trainer account's newest updates; a trainer asking for another gets none (R3). An id our
 * server would refuse is never sent.
 */
export async function loadTrainerUpdates(
  trainerId: string,
  call: Call = callApi,
): Promise<ServerUpdate[]> {
  if (!accountIdOf(trainerId)) return [];
  return loadPage(`/updates?trainerId=${trainerId}&limit=${UPDATES_PAGE_SIZE}`, call);
}

/**
 * One update, or null when it is gone or not the person's to see: our server answers both with
 * "not found" (R3). A link that is not an update id is not found either, without asking.
 */
export async function loadUpdate(id: string, call: Call = callApi): Promise<ServerUpdate | null> {
  if (!updateIdOf(id)) return null;
  const answer = await call(`/updates/${id}`);
  if (!answer.ok && answer.problem === 'not-found') return null;
  if (!answer.ok) throw new ApiFailure(answer.problem);
  const update = readUpdate(answer.data);
  if (!update) throw new ApiFailure('unavailable');
  return update;
}

/** The saved feed's label: the signed-in person's own, so it is never shown to someone else (decision 0067). */
export function feedQuery(session: Session | undefined) {
  const person = session?.userId;
  return { key: ['updates', person] as const, on: person !== undefined };
}

/** Where a query stands, in the words the screens use. */
function loadable(query: { data: unknown; fetchStatus: string; isError: boolean }) {
  return {
    /** True while the first answer is on its way and nothing is saved yet. */
    waiting: query.data === undefined && query.fetchStatus === 'fetching',
    /** True when the last try failed: with no saved copy the screen says so, with one it shows a note. */
    failed: query.isError,
  };
}

/** The Updates feed from our server, newest first. */
export function useFeed() {
  const { key, on } = feedQuery(useSession());
  const query = useQuery({ queryKey: key, queryFn: () => loadFeed(), enabled: on });
  return {
    updates: query.data,
    ...loadable(query),
    reload: async () => {
      if (on) await query.refetch();
    },
  };
}

/**
 * One update by the id in a link. Opened from the feed, it starts from the feed's saved copy, so
 * the page shows at once; a made-up id is never sent.
 */
export function useUpdate(link: unknown) {
  const client = useQueryClient();
  const { key, on } = feedQuery(useSession());
  const id = updateIdOf(link);
  const query = useQuery({
    queryKey: [...key, 'one', id],
    queryFn: () => loadUpdate(id ?? ''),
    enabled: on && id !== undefined,
    initialData: () => client.getQueryData<ServerUpdate[]>(key)?.find((update) => update.id === id),
    initialDataUpdatedAt: () => client.getQueryState(key)?.dataUpdatedAt,
  });
  return {
    /** The update, null when our server has none this person may see, or nothing while it loads. */
    update: id === undefined ? null : query.data,
    ...loadable(query),
    reload: async () => {
      if (on && id !== undefined) await query.refetch();
    },
  };
}

/** One trainer's saved updates: labelled with the person who asks and the trainer, and off for an id that is not one. */
export function trainerUpdatesQuery(session: Session | undefined, trainer: unknown) {
  const feed = feedQuery(session);
  const id = accountIdOf(trainer);
  return { key: [...feed.key, 'trainer', id] as const, id, on: feed.on && id !== undefined };
}

/** One trainer account's updates for their profile, newest first. */
export function useTrainerUpdates(trainer: unknown) {
  const { key, id, on } = trainerUpdatesQuery(useSession(), trainer);
  const query = useQuery({
    queryKey: key,
    queryFn: () => loadTrainerUpdates(id ?? ''),
    enabled: on,
  });
  return {
    updates: query.data,
    ...loadable(query),
    reload: async () => {
      if (on) await query.refetch();
    },
  };
}
