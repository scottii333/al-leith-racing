import { useSyncExternalStore } from 'react';

import { type Person, personKey } from '@/lib/person';
import { clearOnSignOut } from '@/lib/session';

/** One comment under a post. */
export type PostComment = { id: string; author: Person; text: string; at: number };

/** The longest comment a member may write, the same limit our server will check. */
export const COMMENT_MAX = 500;

type Reactions = { comments: PostComment[] };
const EMPTY: Reactions = { comments: [] };

/** The comment text to keep, or nothing when it is empty after trimming. Cut to the limit. */
export function cleanComment(text: string): string | undefined {
  const trimmed = text.trim();
  return trimmed ? trimmed.slice(0, COMMENT_MAX) : undefined;
}

/**
 * Comments, kept on this phone while the app is open; likes are on our server since 2026-12-16. Our
 * server will save comments next, so this store is replaced then, not the screens.
 */
const store = new Map<string, Reactions>();
const listeners = new Set<() => void>();

function update(postKey: string, change: (current: Reactions) => Reactions) {
  store.set(postKey, change(store.get(postKey) ?? EMPTY));
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

clearOnSignOut(() => {
  store.clear();
  listeners.forEach((listener) => listener());
});

/** Adds a comment and says whether it was added (an empty one is not). */
export function addComment(postKey: string, who: Person, text: string): boolean {
  const clean = cleanComment(text);
  if (!clean) return false;
  const at = Date.now();
  update(postKey, (current) => ({
    ...current,
    comments: [
      ...current.comments,
      { id: `${personKey(who)}-${at}`, author: who, text: clean, at },
    ],
  }));
  return true;
}

/** The comments of one post right now. */
export function getPostReactions(postKey: string): Reactions {
  return store.get(postKey) ?? EMPTY;
}

/** The comments of one post, updated on screen as they change. */
export function usePostReactions(postKey: string): Reactions {
  return useSyncExternalStore(subscribe, () => getPostReactions(postKey));
}
