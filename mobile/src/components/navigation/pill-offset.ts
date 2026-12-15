/**
 * How far the chosen-tab highlight sits from the menu's start edge, centred on the chosen tab. The
 * tabs share the width equally; null hides it, for example before the menu is measured.
 */
export function pillOffset(
  index: number,
  count: number,
  width: number,
  pillWidth: number,
): number | null {
  'worklet';
  if (index < 0 || count <= 0 || width <= 0) return null;
  const tabWidth = width / count;
  return index * tabWidth + (tabWidth - pillWidth) / 2;
}

/** The finger's distance from the start edge: from the left, or from the right in Arabic. */
function fromStart(fingerX: number, width: number, rtl: boolean): number {
  'worklet';
  return rtl ? width - fingerX : fingerX;
}

/** While dragging, the highlight is centred under the finger but never leaves the menu. */
export function dragOffset(
  fingerX: number,
  width: number,
  pillWidth: number,
  rtl: boolean,
): number {
  'worklet';
  const centred = fromStart(fingerX, width, rtl) - pillWidth / 2;
  return Math.min(Math.max(centred, 0), Math.max(width - pillWidth, 0));
}

/** The tab under the finger, counted from the start edge; a finger past either end picks the end tab. */
export function tabAtFinger(fingerX: number, count: number, width: number, rtl: boolean): number {
  'worklet';
  if (count <= 0 || width <= 0) return -1;
  const index = Math.floor(fromStart(fingerX, width, rtl) / (width / count));
  return Math.min(Math.max(index, 0), count - 1);
}

/** translateX does not mirror by itself, so in Arabic the highlight moves the other way. */
export function toTranslateX(offset: number, rtl: boolean): number {
  'worklet';
  return rtl ? -offset : offset;
}
