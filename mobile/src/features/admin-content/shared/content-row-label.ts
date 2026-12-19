/** What a screen reader says for a list row: open the item, its line, and that it is hidden. */
export function contentRowLabel(parts: { open: string; sub?: string; hidden?: string }): string {
  return [parts.open, parts.sub, parts.hidden].filter(Boolean).join(', ');
}
