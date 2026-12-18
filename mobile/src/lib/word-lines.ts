/**
 * How many lines a name or title needs if every word has its own line. Used as `numberOfLines`
 * with a shrinking font, so a long word makes the text smaller instead of breaking in the middle.
 */
export function wordLines(text: string): number {
  return Math.max(1, text.split(/\s+/).filter(Boolean).length);
}
