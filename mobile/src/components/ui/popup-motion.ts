/** A soft spring that settles in about a quarter of a second, like the iPhone 26 menu. */
export const POPUP_SPRING = { damping: 20, stiffness: 260, mass: 0.8 };

/** The card starts a little smaller than its final size and grows out of its box. */
export const POPUP_START_SCALE = 0.92;

/**
 * The corner the card grows from: the edge next to its box, so it seems to come out of the field.
 * The reading-start side is the right edge in Arabic.
 */
export function popupOrigin(above: boolean, rightToLeft: boolean) {
  return `${rightToLeft ? '100%' : '0%'} ${above ? '100%' : '0%'}`;
}

/**
 * How the card looks while it opens (0 = just started, 1 = open); the opacity is held at 1 when the
 * spring swings past it. With Reduce Motion the card is simply shown.
 */
export function popupFrame(progress: number, reduceMotion: boolean) {
  'worklet';
  if (reduceMotion) return { opacity: 1, scale: 1 };
  return {
    opacity: Math.min(Math.max(progress, 0), 1),
    scale: POPUP_START_SCALE + (1 - POPUP_START_SCALE) * progress,
  };
}
