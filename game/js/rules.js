// The race itself, with no pictures or sound: who is where, how fast, and what they hit. The screen only draws what this says.
import { LANES, RACE_M, laneX, laneOf } from './track.js';
import { course, seeded, SHOE_GAP } from './course.js';

export const STEP = 1 / 60;
export const BASE = 11.6; // metres per second at a steady gallop
export const METER = 8; // horseshoes that fill the boost ring
export const KINDS = {
  boost: { pace: 1.35, secs: 1.5, worth: 6 },
  ring: { pace: 1.25, secs: 2.5, worth: 5 },
  carrot: { pace: 1.15, secs: 1.4, worth: 4 },
  shoes: { worth: 4 },
  hay: { jump: true, pace: 0.7, secs: 0.85, worth: 0 },
  barrels: { pace: 0.7, secs: 0.85, worth: -8 },
  mud: { pace: 0.8, secs: 0.7, worth: -4 },
  hurdle: { jump: true, pace: 0.9, secs: 0.5, worth: 0 },
};
export const SPRINT = { pace: 1.3, secs: 2.8 };
const PERFECT = { pace: 1.12, secs: 0.8 };
export const HOP = 1.15;
const NOSE = 1.0,
  REACH = 1.25;

export const RIDERS = [
  { stall: 1, name: 'Miss Yechance', speed: 1.0, delay: 0, player: true },
  { stall: 2, name: 'No. 2', speed: 1.0, delay: 0.07 },
  { stall: 3, name: 'No. 3', speed: 0.965, delay: 0.13 },
  { stall: 4, name: 'No. 4', speed: 0.985, delay: 0.03 },
  { stall: 5, name: 'No. 5', speed: 0.95, delay: 0.1 },
];
const PLAYER_LANE = 2;

export class Race {
  constructor({ seed = 0, auto = null, level = 1 } = {}) {
    this.rows = course(seed);
    this.rnd = seeded(seed * 7919 + 13);
    this.events = [];
    this.t = -1;
    this.running = false;
    this.over = false;
    this.finishers = 0;
    this.level = level;
    const lanes = [PLAYER_LANE, 0, 1, 3, 4];
    this.runners = RIDERS.map((r, i) => ({
      ...r,
      id: i,
      k: r.speed * (r.player ? 1 : level),
      auto: r.player ? auto : { err: 0.16, late: 0.24 },
      d: 0,
      v: 0,
      x: laneX(lanes[i]),
      vx: 0,
      target: lanes[i],
      y: 0,
      air: null,
      effects: [],
      shoes: 0,
      meter: 0,
      jumps: 0,
      hits: 0,
      next: 0,
      plan: -1,
      place: i + 1,
      finish: null,
      pace: 1,
      bumped: 0,
      sprinting: 0,
      prev: { d: 0, x: laneX(lanes[i]), y: 0 },
    }));
    this.player = this.runners[0];
    this.order = [...this.runners];
  }

  go() {
    this.running = true;
    this.t = 0;
    this.say('go');
  }
  say(type, runner = null, piece = null, extra = null) {
    this.events.push({ type, runner, piece, extra });
  }
  drain() {
    const e = this.events;
    this.events = [];
    return e;
  }

  steer(r, by) {
    const to = Math.max(0, Math.min(LANES - 1, r.target + by));
    if (to === r.target || r.finish !== null) return false;
    r.target = to;
    this.say('lane', r, null, by);
    return true;
  }

  // The horse stretches or shortens its jump to suit the fence in front, so a fair try clears it.
  jump(r) {
    if (r.air || !this.running || r.v < 3) return false;
    let time = 0.74;
    const fence = this.fence(r);
    if (fence) {
      const reach = (fence.d - r.d - NOSE) / Math.max(r.v, 5);
      if (reach > 0) time = Math.max(0.66, Math.min(0.94, reach / 0.45));
    }
    r.air = { t: 0, time };
    r.jumps++;
    this.say('jump', r);
    return true;
  }

  sprint(r) {
    if (r.meter < METER || !this.running || r.finish !== null) return false;
    r.meter = 0;
    r.sprinting = SPRINT.secs;
    this.push(r, SPRINT);
    this.say('sprint', r);
    return true;
  }

  push(r, { pace, secs }) {
    r.effects.push({ pace, secs, left: secs });
  }

  fence(r) {
    for (let i = r.next; i < this.rows.length && this.rows[i].d - r.d < 16; i++) {
      const p = this.rows[i].pieces[laneOf(r.x)];
      if (KINDS[p.kind].jump && !p.used && p.d > r.d + NOSE) return p;
    }
    return null;
  }

  step() {
    for (const r of this.runners) {
      r.prev.d = r.d;
      r.prev.x = r.x;
      r.prev.y = r.y;
    }
    if (!this.running) return;
    this.t += STEP;
    for (const r of this.runners) {
      if (r.auto && r.finish === null) this.think(r);
      this.move(r);
    }
    this.crowd();
    for (const r of this.runners) this.meet(r);
    this.rank();
  }

  move(r) {
    let up = 1,
      down = 1;
    for (const e of r.effects) {
      e.left -= STEP;
      const s = Math.min(1, e.left / 0.35 + 0.15);
      const p = 1 + (e.pace - 1) * s;
      if (p > 1) up = Math.max(up, p);
      else down = Math.min(down, p);
    }
    if (r.effects.length) r.effects = r.effects.filter(e => e.left > 0);
    r.sprinting = Math.max(0, r.sprinting - STEP);
    r.pace = up * down;
    let want = this.t < r.delay ? 0 : BASE * r.k * r.pace * this.elastic(r);
    if (r.finish !== null) want = Math.max(3.2, BASE * 0.95 - (this.t - r.finish) * 2.2);
    const rate = want < r.v ? (r.finish !== null ? 2 : 7) : r.v < BASE * 0.8 ? 2.1 : 4;
    r.v += (want - r.v) * Math.min(1, rate * STEP);
    r.d += r.v * STEP;

    // A quick, soft slide into the chosen lane: it never overshoots, so the rider always knows where they will end up.
    const w = 9.5,
      gap = laneX(r.target) - r.x;
    r.vx += (gap * w * w - r.vx * 2 * w) * STEP;
    r.vx = Math.max(-8, Math.min(8, r.vx));
    r.x += r.vx * STEP;
    r.bumped = Math.max(0, r.bumped - STEP);

    if (r.air) {
      r.air.t += STEP;
      const p = r.air.t / r.air.time;
      if (p >= 1) {
        r.air = null;
        r.y = 0;
        this.say('land', r);
      } else r.y = Math.sin(Math.PI * p) * HOP;
    }
  }

  // Rivals ease off a little when far ahead and find a little more when far behind, so the finish stays close.
  elastic(r) {
    if (r.player) return 1;
    const gap = this.player.d - r.d;
    return 1 + Math.max(-0.07, Math.min(0.045, gap * 0.0035));
  }

  crowd() {
    const R = this.runners;
    for (let i = 0; i < R.length; i++)
      for (let j = i + 1; j < R.length; j++) {
        const a = R[i],
          b = R[j],
          dd = b.d - a.d,
          dx = b.x - a.x;
        if (Math.abs(dd) < 2.5 && Math.abs(dx) < 1.35) {
          const side = dx === 0 ? (i % 2 ? 1 : -1) : Math.sign(dx),
            push = (1.35 - Math.abs(dx)) / 2;
          // Two horses side by side lean off each other; one straight behind another has to wait or go round.
          if (Math.abs(dd) < 2.0 && Math.abs(dx) > 0.35) {
            a.x -= side * push * 0.35;
            b.x += side * push * 0.35;
            if (!a.bumped && !b.bumped && Math.abs(a.vx - b.vx) > 1.5) {
              this.say('bump', a, null, b);
              a.bumped = b.bumped = 0.6;
            }
          } else {
            const back = dd > 0 ? a : b,
              front = dd > 0 ? b : a;
            back.v = Math.min(back.v, front.v * 0.995);
          }
        } else if (Math.abs(dd) < 3.6 && Math.abs(dx) < 0.8) {
          const back = dd > 0 ? a : b,
            front = dd > 0 ? b : a;
          if (back.v > front.v) back.v += (front.v - back.v) * 0.2;
        }
      }
  }

  meet(r) {
    while (r.next < this.rows.length) {
      const row = this.rows[r.next],
        nose = r.d + NOSE;
      if (nose < row.d) return;
      const p = row.pieces[laneOf(r.x)],
        near = Math.abs(r.x - laneX(p.lane)) < REACH;
      if (p.kind === 'shoes') {
        if (near)
          for (let i = 0; i < 4; i++) if (!p.got[i] && nose >= row.d + i * SHOE_GAP) this.shoe(r, p, i);
        if (nose < row.d + 4 * SHOE_GAP) return;
      } else if (near) this.touch(r, p);
      r.next++;
    }
    if (r.finish === null && r.d + NOSE >= RACE_M) {
      r.finish = this.t - (r.d + NOSE - RACE_M) / r.v;
      this.finishers++;
      r.place = this.finishers;
      this.say('finish', r);
      if (r.player) this.over = true;
    }
  }

  shoe(r, p, i) {
    p.got[i] = true;
    p.left--;
    r.shoes++;
    const full = r.meter < METER && r.meter + 1 >= METER;
    r.meter = Math.min(METER, r.meter + 1);
    this.say('shoe', r, p, i);
    if (full) this.say('meter', r);
  }

  touch(r, p) {
    const spec = KINDS[p.kind];
    if (p.kind === 'boost' || p.kind === 'ring') {
      this.push(r, spec);
      this.say(p.kind, r, p);
    } else if (p.kind === 'carrot') {
      if (!p.used) {
        p.used = true;
        this.push(r, spec);
        this.say('carrot', r, p);
      }
    } else if (p.kind === 'mud') {
      if (r.y < 0.35) {
        this.push(r, spec);
        r.hits++;
        this.say('mud', r, p);
      }
    } else if (p.kind === 'barrels') {
      if (!p.used) {
        p.used = true;
        this.push(r, spec);
        r.hits++;
        this.say('barrels', r, p);
      }
    } else {
      if (p.used) return; // somebody already knocked it down
      const at = r.air ? r.air.t / r.air.time : -1;
      if (at >= 0.1 && at <= 0.82) {
        const perfect = at > 0.3 && at < 0.56;
        if (perfect) this.push(r, PERFECT);
        this.say('clear', r, p, perfect);
      } else {
        p.used = true;
        this.push(r, spec);
        r.hits++;
        this.say(p.kind === 'hay' ? 'hay' : 'clip', r, p);
      }
    }
  }

  think(r) {
    const row = this.rows[r.next];
    if (!row) {
      if (r.meter >= METER) this.sprint(r);
      return;
    }
    const away = row.d - r.d;
    if (r.plan !== row.index && away < 21) {
      r.plan = row.index;
      const cur = r.target,
        options = [];
      for (let L = 0; L < LANES; L++) if (Math.abs(L - cur) <= 2 && !this.blocked(r, L)) options.push(L);
      if (!options.length) options.push(cur);
      const score = L => {
        const p = row.pieces[L];
        return (p.used ? 0 : KINDS[p.kind].worth) - 0.6 * Math.abs(L - cur) + (L === cur ? 0.01 : 0);
      };
      r.target =
        this.rnd() < r.auto.err
          ? options[Math.floor(this.rnd() * options.length)]
          : options.reduce((a, b) => (score(b) > score(a) ? b : a));
      r.miss = this.rnd() < r.auto.late;
    }
    const p = row.pieces[laneOf(r.x)];
    if (KINDS[p.kind].jump && !p.used && !r.air) {
      const reach = (p.d - r.d - NOSE) / Math.max(r.v, 5);
      if (!r.miss && reach < 0.34 && reach > 0) this.jump(r);
    }
    if (r.meter >= METER && away > 8 && !KINDS[p.kind].jump) this.sprint(r);
  }

  blocked(r, lane) {
    const lo = Math.min(laneOf(r.x), lane),
      hi = Math.max(laneOf(r.x), lane);
    return this.runners.some(o => {
      if (o === r) return false;
      const gap = Math.abs(o.d - r.d),
        at = laneOf(o.x);
      return (gap < 5 && (at === lane || o.target === lane)) || (gap < 3 && at > lo && at < hi);
    });
  }

  rank() {
    this.order.sort((a, b) =>
      a.finish !== null && b.finish !== null
        ? a.finish - b.finish
        : a.finish !== null
          ? -1
          : b.finish !== null
            ? 1
            : b.d - a.d,
    );
    this.order.forEach((r, i) => {
      if (r.player && this.t > 2.5 && r.finish === null && i + 1 < r.place) this.say('overtake', r);
      r.place = i + 1;
    });
  }
}
