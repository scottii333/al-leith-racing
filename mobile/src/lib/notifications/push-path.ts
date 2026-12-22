import { inAppPath } from './in-app-path';

type Data = Record<string, unknown>;

const text = (data: Data, name: string): string | undefined => {
  const value = data[name];
  return typeof value === 'string' && value !== '' ? value : undefined;
};

/** A page that needs one id, or the list page when the push carries none. */
function withId(data: Data, name: string, page: string, list: string): string {
  const id = text(data, name);
  return id ? `${page}/${encodeURIComponent(id)}` : list;
}

/** A real push keeps its custom keys in the trigger's payload; `content.data` only has the "body" key. */
export function pushDataOf(contentData: unknown, trigger: unknown): unknown {
  const t = trigger as { type?: unknown; payload?: unknown } | null;
  return t?.type === 'push' && typeof t.payload === 'object' && t.payload !== null
    ? t.payload
    : contentData;
}

type Place = (data: Data, bell: string) => string;

const ofUpdate: Place = (d) => withId(d, 'updateId', '/members/post', '/members/home');

// Each kind and its page; a missing id falls back to that kind's list.
const PLACES: Record<string, Place> = {
  newPost: ofUpdate,
  postLiked: ofUpdate,
  newComment: ofUpdate,
  newReply: ofUpdate,
  newWin: (d, bell) => withId(d, 'slug', '/win', bell),
  horseAdded: () => '/members/horses',
  raceDay: () => '/members/races',
  raceAdded: (d) => withId(d, 'raceEntryId', '/members/race', '/members/races'),
  newReport: (d) => withId(d, 'reportId', '/members/admin-report', '/members/account'),
};

/** The page a tapped push opens: the server sends only a kind and ids, so the app picks it, else the Notifications page. */
export function pushPath(data: unknown, signedIn: boolean): string {
  const bell = signedIn ? '/members/notifications' : '/notifications';
  if (typeof data !== 'object' || data === null) return bell;
  const d = data as Data;
  const kind = text(d, 'kind');
  const place = kind !== undefined && Object.hasOwn(PLACES, kind) ? PLACES[kind] : undefined;
  return inAppPath(place ? place(d, bell) : bell) ?? bell;
}
