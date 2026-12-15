import type { LoadState } from '@/lib/api/load-state';

/** Where a trainer's one Add sits: the pill at the top, or the button in the empty note. */
export type AddPlace = 'top' | 'note';

/**
 * Picks the one place for Add, so a screen never shows two or none. Only a loaded, empty list moves
 * it into the note; while loading or after a failure it stays at the top.
 */
export function addPlace(state: LoadState, empty: boolean): AddPlace {
  return state === 'ready' && empty ? 'note' : 'top';
}
