// The course: two 250 m straights and two bends, run left-handed. A race is the last 600 m before the winning post.
export const HALF = 125,
  RADIUS = 80,
  WIDTH = 15;
export const RACE_M = 600,
  FINISH_X = 62.5;
export const LANES = 5,
  LANE_W = 2.6;

const STRAIGHT = 2 * HALF,
  BEND = Math.PI * RADIUS;
export const LOOP = 2 * (STRAIGHT + BEND);
const START_S = FINISH_X + HALF - RACE_M;

export const laneX = lane => (lane - (LANES - 1) / 2) * LANE_W;
export const laneOf = x => Math.max(0, Math.min(LANES - 1, Math.round(x / LANE_W + (LANES - 1) / 2)));

// Distance `d` runs along the middle of the turf from the stalls; `x` is metres to the runner's right (away from the infield).
export function place(d, x = 0, out = {}) {
  let s = (START_S + d) % LOOP;
  if (s < 0) s += LOOP;
  const r = RADIUS + x;
  if (s < STRAIGHT) {
    out.x = -HALF + s;
    out.z = r;
    out.tx = 1;
    out.tz = 0;
    out.bend = 0;
  } else if ((s -= STRAIGHT) < BEND) {
    const a = s / RADIUS,
      sin = Math.sin(a),
      cos = Math.cos(a);
    out.x = HALF + r * sin;
    out.z = r * cos;
    out.tx = cos;
    out.tz = -sin;
    out.bend = 1;
  } else if ((s -= BEND) < STRAIGHT) {
    out.x = HALF - s;
    out.z = -r;
    out.tx = -1;
    out.tz = 0;
    out.bend = 0;
  } else {
    const a = (s - STRAIGHT) / RADIUS,
      sin = Math.sin(a),
      cos = Math.cos(a);
    out.x = -HALF - r * sin;
    out.z = -r * cos;
    out.tx = -cos;
    out.tz = sin;
    out.bend = 1;
  }
  out.yaw = Math.atan2(out.tx, out.tz);
  return out;
}
