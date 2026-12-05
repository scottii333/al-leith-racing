import { useSyncExternalStore } from 'react';

import { clearOnSignOut, type Session } from '@/lib/session';

/** Someone who watched an update: an owner or the admin, by their account id. */
export type Viewer = { id: string; name?: string };
export type UpdateView = Viewer & { at: number };

/**
 * Who counts as a viewer. Only owners and the admin: the trainers' own plays are not views, and
 * an old pass without an account id cannot be told apart, so it is not counted.
 */
export function viewerOf(session: Session | undefined): Viewer | undefined {
  if (!session || session.role === 'trainer' || !session.userId) return undefined;
  return { id: session.userId, name: session.fullName };
}

/**
 * Adds a view to an update's list, newest first. Each person counts once; watching again moves them
 * to the top with the new time.
 */
export function withView(
  views: readonly UpdateView[],
  viewer: Viewer,
  at: number,
): readonly UpdateView[] {
  return [{ ...viewer, at }, ...views.filter((view) => view.id !== viewer.id)];
}

// Kept on this phone while the app is open, until our server records who watched (decision 0034).
let byUpdate: ReadonlyMap<string, readonly UpdateView[]> = new Map();
const NONE: readonly UpdateView[] = [];
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

clearOnSignOut(() => {
  byUpdate = new Map();
  listeners.forEach((listener) => listener());
});

/** Records that someone pressed Play on an update. Does nothing for someone who is not a viewer. */
export function recordView(updateKey: string, viewer: Viewer | undefined, at = Date.now()) {
  if (!viewer) return;
  const next = new Map(byUpdate);
  next.set(updateKey, withView(byUpdate.get(updateKey) ?? NONE, viewer, at));
  byUpdate = next;
  listeners.forEach((listener) => listener());
}

export function getViews(updateKey: string): readonly UpdateView[] {
  return byUpdate.get(updateKey) ?? NONE;
}

/** The updates one person has already pressed Play on, at this moment. */
export function watchedBy(viewerId: string | undefined): ReadonlySet<string> {
  const watched = new Set<string>();
  if (!viewerId) return watched;
  byUpdate.forEach((views, updateKey) => {
    if (views.some((view) => view.id === viewerId)) watched.add(updateKey);
  });
  return watched;
}

/** Who watched an update, newest first, updated on screen when someone presses Play. */
export function useViews(updateKey: string): readonly UpdateView[] {
  return useSyncExternalStore(subscribe, () => getViews(updateKey));
}

/** For tests only. */
export function resetViews() {
  byUpdate = new Map();
}
