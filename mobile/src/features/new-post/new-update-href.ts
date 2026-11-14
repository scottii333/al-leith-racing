import type { Href } from 'expo-router';

/**
 * Where the menu's + opens New update: over the tab the trainer is on, so closing it returns there.
 * Races has no page stack of its own, so from Races it opens over Updates, where the new update shows.
 */
export function newUpdateHref(segments: readonly string[]): Href {
  const tab = segments[1];
  if (tab === '(horses)') return '/members/(horses)/new-post';
  if (tab === '(account)') return '/members/(account)/new-post';
  return '/members/(home)/new-post';
}
