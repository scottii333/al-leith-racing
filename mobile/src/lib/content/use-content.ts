import { useQuery } from '@tanstack/react-query';

import { serverData } from '@/lib/api/server-data';
import { contentLoader } from '@/lib/content/load-content';
import { SNAPSHOT } from '@/lib/content/snapshot';
import type { Content } from '@/lib/content/types';

export const CONTENT_KEY = ['content'] as const;

/** Asked again when the app returns, at most this often (R32). */
const FRESH_MS = 5 * 60_000;

/** Where the content on screen came from: the copy inside the app, or our server. */
export type ContentSource = 'snapshot' | 'server';

/**
 * The public content: the newest answer from our server, else the last good one, else the copy
 * bundled in the app, so a screen never starts empty and never needs a loading or error state.
 */
export function useContent() {
  const query = useQuery({
    queryKey: CONTENT_KEY,
    queryFn: contentLoader.load,
    staleTime: FRESH_MS,
  });
  const content: Content = query.data ?? contentLoader.lastGood() ?? SNAPSHOT;
  const source: ContentSource = content === SNAPSHOT ? 'snapshot' : 'server';
  const asking = query.isFetching;
  return { content, source, asking, refresh: async () => void (await query.refetch()) };
}

/** Asks our server again at once, for after the admin saved a change on this phone (R32). */
export function refreshContent(): Promise<void> {
  return serverData.invalidateQueries({ queryKey: CONTENT_KEY });
}
