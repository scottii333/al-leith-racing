/**
 * True when every word typed appears somewhere in the given texts, ignoring capital letters
 * and extra spaces. Nothing typed matches everything.
 */
export function matchesQuery(texts: readonly string[], query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const haystack = texts.join(' ').toLowerCase();
  return words.every((word) => haystack.includes(word));
}
