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
  /** From the bottom of the layer up to the card's bottom edge; a card above its box hangs from it. */
  bottom: number;
  /** The tallest the card may be; a card that fits its content is shorter and keeps its edge. */
  height: number;
  above: boolean;
};

/**
 * Where the floating card goes so it never covers the box that opened it (rule R30): under the box,
 * or above when there is more room there. Above, it hangs from `bottom`, so a card shorter than
 * `cardHeight` still sits `gap` from its box.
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
    bottom: screen.height - (anchor.y - gap),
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
