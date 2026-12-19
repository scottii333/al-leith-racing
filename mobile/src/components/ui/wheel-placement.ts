export type WheelAnchor = { x: number; y: number; width: number; height: number };

type PlacementInput = {
  /** Where the box that opened the card is, in window coordinates. */
  anchor: WheelAnchor;
  screen: { width: number; height: number };
  /** The space the card must keep clear at the top (status bar) and the bottom (home bar or keyboard). */
  topInset: number;
  bottomInset: number;
  cardHeight: number;
  /** How wide the card is; the box's own width when left out. */
  cardWidth?: number;
  gap: number;
  rightToLeft: boolean;
};

export type WheelPlacement = {
  /** The distance from the reading-start edge: the phone mirrors it by itself in Arabic. */
  start: number;
  top: number;
  height: number;
  above: boolean;
};

/**
 * Where the floating year card goes so it never covers the box that opened it (rule: a popup never
 * hides its trigger). It sits under the box, or above it when there is more room there, and is
 * made shorter rather than drawn over the box.
 */
export function wheelPlacement(input: PlacementInput): WheelPlacement {
  const { anchor, screen, topInset, bottomInset, cardHeight, gap, rightToLeft } = input;
  const width = input.cardWidth ?? anchor.width;
  const below = anchor.y + anchor.height + gap;
  const roomBelow = screen.height - bottomInset - below;
  const roomAbove = anchor.y - gap - topInset;
  const above = roomBelow < cardHeight && roomAbove > roomBelow;
  const height = Math.max(0, Math.min(cardHeight, above ? roomAbove : roomBelow));
  // A card wider than its box lines up with the box's reading-start edge: its right edge in Arabic.
  const wanted = rightToLeft ? anchor.x + anchor.width - width : anchor.x;
  const left = Math.min(Math.max(wanted, 0), Math.max(0, screen.width - width));
  return {
    // The window reports the box from the physical left; in Arabic `start` counts from the right.
    start: rightToLeft ? screen.width - left - width : left,
    top: above ? anchor.y - gap - height : below,
    height,
    above,
  };
}

/**
 * Moves a box measured in the window into the coordinates of the host that draws its card. Both are
 * measured in the same window, so what the sheet is offset by cancels out.
 */
export function hostRelative(box: WheelAnchor, host: { x: number; y: number }): WheelAnchor {
  return { ...box, x: box.x - host.x, y: box.y - host.y };
}
