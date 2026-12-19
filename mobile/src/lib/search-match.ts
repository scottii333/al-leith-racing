/** Plain letters: capitals and accent or vowel marks removed, so "Francois" finds "François". */
function plain(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/**
 * True when every word typed appears somewhere in the given texts, ignoring capital letters,
 * accents and extra spaces. Nothing typed matches everything.
 */
export function matchesQuery(texts: readonly string[], query: string): boolean {
  const words = plain(query).split(/\s+/).filter(Boolean);
  const haystack = plain(texts.join(' '));
  return words.every((word) => haystack.includes(word));
}
