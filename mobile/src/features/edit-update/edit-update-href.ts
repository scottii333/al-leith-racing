import type { Href } from 'expo-router';

/** The Edit update screen for one update, opened over the tab the trainer is on. */
export function editUpdateHref(id: string): Href {
  return `/members/edit-update/${encodeURIComponent(id)}`;
}
