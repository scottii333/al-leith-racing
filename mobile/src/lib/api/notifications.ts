import { useQuery } from '@tanstack/react-query';

import { ApiFailure, type createApiClient } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { record, text, uuid } from '@/lib/api/read';
import { photoLink } from '@/lib/photo-url';
import type { ReportKind } from '@/lib/api/reports';
import { useSession } from '@/lib/session';

type ApiCall = ReturnType<typeof createApiClient>;

/** What a notification is about. A row of a kind this app does not know yet is left out. */
export const NOTICE_KINDS = [
  'newPost',
  'postLiked',
  'newComment',
  'newReply',
  'horseAdded',
  'newWin',
  'raceDay',
  'raceAdded',
  'newReport',
] as const;
export type ServerNoticeKind = (typeof NOTICE_KINDS)[number];

/** One line of the signed-in person's Notifications, as our server keeps it. */
export type ServerNotice = {
  id: string;
  kind: ServerNoticeKind;
  unread: boolean;
  /** Who did it; nothing when the news is from the club. */
  actorName?: string;
  /** The person's profile photo, when our server sends one. */
  actorPhotoUrl?: string;
  /** The horse an update is about, or the horse added. */
  horseName?: string;
  /** The horse added, so its notification opens that horse's page. */
  horseSlug?: string;
  /** The update a post, like, comment or reply is about, so its notification opens that update. */
  updateId?: string;
  win?: {
    raceEn: string;
    raceAr: string;
    venueEn: string;
    venueAr: string;
    horse: string;
    slug: string;
  };
  raceDay?: { date: string; venue: string };
  /** A trainer's new race: its name, racecourse, day and horse, as the trainer typed them. */
  raceEntry?: { race: string; racecourse: string; date: string; horse: string; id?: string };
  /** A member's report, for the system admin: its id and what was reported. */
  report?: { id: string; kind: ReportKind };
};

/** The saved lists' labels: the bell's number and the list belong to one signed-in person. */
export const unreadKey = (person: string | undefined) =>
  ['notifications', 'unread', person] as const;
export const noticesKey = (person: string | undefined) =>
  ['notifications', 'list', person] as const;

/** The most our server sends in one page; older ones are not shown. */
export const NOTICES_PAGE = 50;

const isKind = (value: unknown): value is ServerNoticeKind =>
  NOTICE_KINDS.includes(value as ServerNoticeKind);

function readWin(value: unknown): ServerNotice['win'] {
  const win = record(value);
  const parts = {
    raceEn: text(win?.raceNameEn),
    raceAr: text(win?.raceNameAr),
    venueEn: text(win?.racecourseEn),
    venueAr: text(win?.racecourseAr),
    horse: text(win?.horseName),
    slug: text(win?.slug),
  };
  const complete = Object.values(parts).every((part) => part !== undefined);
  return complete ? (parts as NonNullable<ServerNotice['win']>) : undefined;
}

function readRaceDay(value: unknown): ServerNotice['raceDay'] {
  const day = record(value);
  const date = text(day?.raceDate);
  const venue = text(day?.venue);
  return date && venue ? { date, venue } : undefined;
}

function readRaceEntry(value: unknown): ServerNotice['raceEntry'] {
  const entry = record(value);
  const parts = {
    race: text(entry?.raceName),
    racecourse: text(entry?.racecourse),
    date: text(entry?.raceDate),
    horse: text(record(entry?.horse)?.name),
  };
  const complete = Object.values(parts).every((part) => part !== undefined);
  if (!complete) return undefined;
  // The race's id opens its page; without it the notification still shows and opens Races.
  return { ...(parts as NonNullable<ServerNotice['raceEntry']>), id: text(entry?.id) };
}

const REPORT_KINDS: readonly ReportKind[] = ['update', 'comment', 'member'];

function readReport(value: unknown): ServerNotice['report'] {
  const report = record(value);
  const id = uuid(report?.id);
  const kind = report?.kind as ReportKind;
  return id && REPORT_KINDS.includes(kind) ? { id, kind } : undefined;
}

const withUpdate = (notice: ServerNotice) =>
  notice.actorName !== undefined && notice.horseName !== undefined;

/** What each kind needs to be shown; a row without it is left out. */
const COMPLETE: Record<ServerNoticeKind, (notice: ServerNotice) => boolean> = {
  newPost: withUpdate,
  postLiked: withUpdate,
  newComment: withUpdate,
  // The update may have no horse now, so a reply needs only who wrote it.
  newReply: (notice) => notice.actorName !== undefined,
  horseAdded: (notice) => notice.horseName !== undefined,
  newWin: (notice) => notice.win !== undefined,
  raceDay: (notice) => notice.raceDay !== undefined,
  raceAdded: (notice) => notice.actorName !== undefined && notice.raceEntry !== undefined,
  newReport: (notice) => notice.actorName !== undefined && notice.report !== undefined,
};

/** The horse of the update, or the horse added. */
function horseName(row: Record<string, unknown>): string | undefined {
  return text(record(record(row.update)?.horse)?.name) ?? text(record(row.horse)?.name);
}

/** One row of the answer, or nothing when it lacks what its kind needs, so one bad row never blanks the list. */
export function readServerNotice(value: unknown): ServerNotice | undefined {
  const row = record(value) ?? {};
  const id = text(row.id);
  if (!id || !isKind(row.kind)) return undefined;
  const notice: ServerNotice = {
    id,
    kind: row.kind,
    unread: row.readAt === null || row.readAt === undefined,
    actorName: text(record(row.actor)?.fullName),
    actorPhotoUrl: photoLink(record(row.actor)?.photoUrl),
    horseName: horseName(row),
    horseSlug: text(record(row.horse)?.slug),
    // An id of the wrong shape is dropped, so the notification still shows and opens Updates.
    updateId: uuid(record(row.update)?.id),
    win: readWin(row.win),
    raceDay: readRaceDay(row.raceDay),
    raceEntry: readRaceEntry(row.raceEntry),
    report: readReport(row.report),
  };
  return COMPLETE[notice.kind](notice) ? notice : undefined;
}

/** The newest notifications, or nothing when the answer is not a page. */
export function readNotices(data: unknown): ServerNotice[] | undefined {
  const page = record(data);
  if (!page || !Array.isArray(page.items)) return undefined;
  return page.items.map(readServerNotice).filter((notice) => notice !== undefined);
}

/** Asks our server for the signed-in person's newest notifications, newest first. */
export async function loadNotices(call: ApiCall): Promise<ServerNotice[]> {
  const answer = await call(`/notifications?limit=${NOTICES_PAGE}`);
  if (!answer.ok) throw new ApiFailure(answer.problem);
  const notices = readNotices(answer.data);
  if (!notices) throw new ApiFailure('unavailable');
  return notices;
}

/**
 * The signed-in person's Notifications list from our server. It is never treated as fresh: each
 * time the list opens (or the app comes back to the front while it is open) it asks again, so
 * Notifications are marked read only after this visit's answer was shown.
 */
export function useNotices() {
  const session = useSession();
  const person = session?.userId;
  const query = useQuery({
    queryKey: noticesKey(person),
    queryFn: () => loadNotices(callApi),
    enabled: person !== undefined,
    staleTime: 0,
  });
  return {
    notices: query.data,
    waiting: query.data === undefined && query.fetchStatus === 'fetching',
    failed: query.isError,
    /** Asking again at this moment, so the screen does not mark what it has not shown yet. */
    fetching: query.isFetching,
    /** When the last good answer arrived, in milliseconds. */
    answeredAt: query.dataUpdatedAt,
    reload: () => query.refetch(),
  };
}
