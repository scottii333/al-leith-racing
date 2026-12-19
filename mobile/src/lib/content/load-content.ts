import { ApiFailure, type PublicAnswer, type PublicRequest } from '@/lib/api/client';
import { callPublic } from '@/lib/api/public-api';
import { readContent } from '@/lib/content/read-content';
import type { Content } from '@/lib/content/types';

type Call = (path: string, request?: PublicRequest) => Promise<PublicAnswer>;

/** A copy older than this may hold photo links near their end (they last an hour), so it is asked for in full. */
const TAG_LIFE_MS = 45 * 60_000;

/** The last good answer, the tag our server gave it and the moment its photo links were made. */
type Held = { content: Content; etag?: string; at: number };

/**
 * Loads `GET /content` and keeps the last good answer. The tag of that answer is sent back only
 * while it is young, so an "unchanged" never leaves the phone with expired photo links (R32).
 */
export function createContentLoader(call: Call = callPublic, now: () => number = Date.now) {
  let held: Held | undefined;

  async function load(): Promise<Content> {
    const young = held && now() - held.at < TAG_LIFE_MS ? held : undefined;
    const answer = await call('/content', { ifNoneMatch: young?.etag });
    if (!answer.ok) throw new ApiFailure(answer.problem);
    if ('notModified' in answer) {
      if (!young) throw new ApiFailure('unavailable');
      return young.content;
    }
    const content = readContent(answer.data);
    // An answer of the wrong shape is our server misbehaving: the last good one stays.
    if (!content) throw new ApiFailure('unavailable');
    held = { content, etag: answer.etag, at: now() };
    return content;
  }

  return { load, lastGood: (): Content | undefined => held?.content };
}

/** The one loader of the app. */
export const contentLoader = createContentLoader();
