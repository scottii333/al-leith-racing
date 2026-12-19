import { type LoadState, loadState } from '@/lib/api/load-state';
import type { HorseWin } from '@/lib/api/horse-wins';

type RecordLoad = {
  /** The saved answer from our server, or nothing yet. */
  wins: readonly HorseWin[] | undefined;
  /** True while the shimmer must show: from `useSlowWait`. */
  slow: boolean;
  /** True when the last try failed. */
  failed: boolean;
};

/** What a horse's Record draws, worked out from where the list stands. */
export type WinRecordView = {
  state: LoadState;
  /** The rows, newest race first, and none until the list is ready. */
  wins: readonly HorseWin[];
  /** True only when the list really loaded and holds no win, so "No wins on record yet." never shows while waiting. */
  empty: boolean;
  /** True when the rows are a saved copy that could not be refreshed. */
  stale: boolean;
};

/** One of the four situations every list draws (decision 0064), and the rows for the ready one. */
export function winRecordView({ wins, slow, failed }: RecordLoad): WinRecordView {
  const state = loadState({ loaded: wins !== undefined, slow, failed });
  const shown = state === 'ready' && wins ? wins : [];
  return {
    state,
    wins: shown,
    empty: state === 'ready' && shown.length === 0,
    stale: state === 'ready' && failed,
  };
}
