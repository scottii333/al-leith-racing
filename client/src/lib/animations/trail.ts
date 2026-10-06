/** One card on the trail, measured in pixels from the top/start of the list. */
export type TrailStop = {
  /** Top and bottom edge of the card. */
  top: number;
  bottom: number;
  /** Where the path runs beside this card (x). */
  lane: number;
  /** Where the card's dot sits on the path (y). */
  node: number;
};

const STEP = 6;
const WAVE = 240;

/**
 * The path sways gently down beside each card, then sweeps across to the
 * next card's side in the gap between them — a snake that changes sides.
 * The sway fades out at both ends of each card, so it joins the sweeps
 * smoothly, and passes back through the lane at the card's middle, where
 * its dot sits.
 */
export function buildTrailPath(stops: TrailStop[], sway: number): string {
  if (stops.length === 0) return "";
  let d = `M${stops[0].lane} ${stops[0].top}`;
  stops.forEach((stop, i) => {
    const length = stop.bottom - stop.top;
    // An even number of half-waves, so the path is back on the lane at the dot.
    const halves = Math.max(2, 2 * Math.round(length / WAVE / 2));
    for (let y = stop.top + STEP; y < stop.bottom; y += STEP) {
      const t = (y - stop.top) / length;
      const x =
        stop.lane +
        sway * Math.sin(Math.PI * halves * t) * Math.sin(Math.PI * t);
      d += ` L${x.toFixed(1)} ${y}`;
    }
    d += ` L${stop.lane} ${stop.bottom}`;
    const next = stops[i + 1];
    if (!next) return;
    const mid = (stop.bottom + next.top) / 2;
    d += ` C${stop.lane} ${mid} ${next.lane} ${mid} ${next.lane} ${next.top}`;
  });
  return d;
}

/**
 * The distance along `path` at which it reaches height `y`. The path only
 * ever moves down, so a binary search finds it.
 */
export function lengthAtY(path: SVGPathElement, total: number, y: number) {
  let low = 0;
  let high = total;
  for (let i = 0; i < 24; i++) {
    const mid = (low + high) / 2;
    if (path.getPointAtLength(mid).y < y) low = mid;
    else high = mid;
  }
  return high;
}

/**
 * Shows the first `fraction` (0–1) of a path drawn with `pathLength={1}` as
 * solid. Because it counts in fractions, it is right even in the frame where
 * the path has just been redrawn at a new size, and it stays hidden until the
 * knight has actually set off.
 */
export function showDrawn(path: SVGPathElement | null, fraction: number) {
  if (!path) return;
  const clamped = Math.min(Math.max(fraction, 0), 1);
  path.style.strokeDasharray = "1";
  path.style.strokeDashoffset = String(1 - clamped);
  path.style.opacity = clamped > 0.0005 ? "1" : "0";
}

/** What a drawn path starts as: invisible, until the knight sets off. */
export const DRAWN_START = {
  strokeDasharray: 1,
  strokeDashoffset: 1,
  opacity: 0,
} as const;
