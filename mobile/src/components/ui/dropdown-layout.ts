/** A row's height at the phone's text size: never less than the canvas, taller as the words grow. */
export function scaledHeight(base: number, fontScale: number): number {
  return Math.round(base * Math.max(1, fontScale));
}

type RowSizes = { rowHeight: number; pad: number };

/** Up to this many rows the card shows them all; a longer list shows five and a half, so it is clear it scrolls. */
const FULL_ROWS = 6;
const PEEK_ROWS = 5.5;

/** How tall the choices card is, as on the canvas: every row plus a little air above and below. */
export function dropdownHeight(rowCount: number, { rowHeight, pad }: RowSizes): number {
  const shown = rowCount <= FULL_ROWS ? rowCount : PEEK_ROWS;
  return pad * 2 + shown * rowHeight;
}

/** The row to mark as chosen: the "none" row (when there is one) while nothing is chosen. */
export function selectedRow(
  ids: readonly string[],
  value: string | undefined,
  hasNone: boolean,
): number | undefined {
  const index = value === undefined ? -1 : ids.indexOf(value);
  if (index >= 0) return index + (hasNone ? 1 : 0);
  return hasNone && value === undefined ? 0 : undefined;
}

/** How far to scroll the card at first so the chosen row is in view, in the middle when it can be. */
export function firstOffset(
  row: number | undefined,
  rowCount: number,
  viewport: number,
  { rowHeight, pad }: RowSizes,
): number {
  if (row === undefined) return 0;
  const content = pad * 2 + rowCount * rowHeight;
  const middle = pad + row * rowHeight - (viewport - rowHeight) / 2;
  return Math.min(Math.max(0, middle), Math.max(0, content - viewport));
}
