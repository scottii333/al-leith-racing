import { loadState, type LoadState } from '@/lib/api/load-state';
import type { UpcomingRace } from '@/lib/api/races';
import { upcomingRacesOf } from '@/lib/data/trainer-races';

type OwnRacesLoad = {
  /** The saved answer from our server, or nothing yet. */
  races: readonly UpcomingRace[] | undefined;
  /** True while the shimmer must show: from `useSlowWait`. */
  slow: boolean;
  /** True when the last try failed. */
  failed: boolean;
};

/** What a trainer's Races draws, worked out from where the list stands. */
export type OwnRacesView = {
  state: LoadState;
  /** The cards: the races from today on, soonest first, and none until the list is ready. */
  races: UpcomingRace[];
  /** True only when the list really loaded and holds no race, so "No races yet" never shows while waiting. */
  empty: boolean;
  /** True when the cards are a saved copy that could not be refreshed. */
  stale: boolean;
};

/** One of the four situations every list draws (decision 0064), and the cards for the ready one. */
export function ownRacesView({ races, slow, failed }: OwnRacesLoad, today: string): OwnRacesView {
  const state = loadState({ loaded: races !== undefined, slow, failed });
  const shown = state === 'ready' && races ? upcomingRacesOf(races, today) : [];
  return {
    state,
    races: shown,
    empty: state === 'ready' && shown.length === 0,
    stale: state === 'ready' && failed,
  };
}
