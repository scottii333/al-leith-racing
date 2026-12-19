import type { LoadState } from '@/lib/api/load-state';

/** The Trainers row steps aside while a filter is on, and when the updates could not load (as on the canvas). */
export function showTrainersRow(feedState: LoadState, filtering: boolean): boolean {
  return !filtering && feedState !== 'problem';
}
