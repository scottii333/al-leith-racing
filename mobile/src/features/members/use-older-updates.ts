import { useEffect, useState } from 'react';

/** A search or filter may find little in the updates loaded so far, so more are asked for until this many show. */
const ENOUGH_FOUND = 5;

type FeedEnd = {
  /** The last update shown, and the one that was last when the reader came near the end. */
  last: string | undefined;
  reached: string | undefined;
  shown: number;
  filtering: boolean;
};

/**
 * True while the list needs older updates: the reader is near its end, or a filter shows too few. The
 * list itself speaks up only once per length, so an older page that adds nothing must not end it.
 */
export function wantsOlder({ last, reached, shown, filtering }: FeedEnd): boolean {
  return (last !== undefined && last === reached) || (filtering && shown < ENOUGH_FOUND);
}

type OlderPages = {
  hasMore: boolean;
  asking: boolean;
  moreFailed: boolean;
  loadMore: () => Promise<void>;
};

/** Loads older updates as the reader nears the end, one page at a time, and says what stands at the end. */
export function useOlderUpdates(
  pages: OlderPages,
  shown: readonly { key: string }[],
  filtering: boolean,
) {
  const { hasMore, asking, moreFailed, loadMore } = pages;
  const [reached, setReached] = useState<string>();
  const last = shown.at(-1)?.key;
  const wanted =
    hasMore && !moreFailed && wantsOlder({ last, reached, shown: shown.length, filtering });
  // Whatever is already on its way comes first; this runs again once it has arrived.
  const ask = wanted && !asking;
  useEffect(() => {
    if (ask) void loadMore();
  }, [ask, loadMore]);
  return {
    /** The spinner while older updates are coming, the problem when they did not, or nothing. */
    end: moreFailed ? ('problem' as const) : wanted ? ('loading' as const) : undefined,
    onEndReached: () => setReached(last),
    /** Back at the top: older updates wait until the reader nears the end again. */
    backToTop: () => setReached(undefined),
  };
}
