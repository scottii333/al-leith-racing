// The words, buttons and small map over the race.
import { HALF, RACE_M, place } from './track.js';
import { METER } from './rules.js';
import { word, suffix, nameOf } from './words.js';

const $ = id => document.getElementById(id);
// Jacket, sleeves and cap of each rider, as they look on the turf.
const COLOURS = [
  ['#2f55c8', '#ffffff', '#2f55c8'],
  ['#1f9d55', '#ffffff', '#ffffff'],
  ['#ffd02e', '#23242c', '#23242c'],
  ['#8e3fb0', '#f2c84b', '#f2c84b'],
  ['#63b4f4', '#ffffff', '#63b4f4'],
];
export const SILKS = COLOURS.map(c => c[0]);
export const silk = n => {
  const [jacket, sleeve, cap] = COLOURS[n];
  return `<svg class="silk" viewBox="0 0 18 18" aria-hidden="true"><rect x="3" y="8" width="12" height="9" rx="4" fill="${jacket}"/><rect x="2" y="8" width="3.6" height="7.4" rx="1.8" fill="${sleeve}"/><rect x="12.4" y="8" width="3.6" height="7.4" rx="1.8" fill="${sleeve}"/><circle cx="9" cy="4.8" r="4" fill="${cap}"/></svg>`;
};
export const clock = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`;

export class Hud {
  constructor() {
    this.last = {};
    this.root = $('hud');
  }

  setup(race) {
    this.last = {};
    this.root.classList.remove('off');
    $('toast').replaceChildren();
    this.hint('');
    this.rows = race.runners.map(r => {
      const li = document.createElement('li');
      li.className = r.player ? 'me' : '';
      li.innerHTML = `<b></b>${silk(r.id)}<span></span>`;
      li.children[2].textContent = nameOf(r);
      return li;
    });
    $('leaders').replaceChildren(...this.rows);
    this.dots = race.runners.map(r => {
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('r', r.player ? 6 : 4);
      c.setAttribute('fill', r.player ? '#d7263d' : SILKS[r.id]);
      if (r.player) c.style.cssText = 'stroke:#fff;stroke-width:2.4';
      return c;
    });
    $('dots').replaceChildren(...[...this.dots].reverse());
    this.update(race, true);
  }

  set(id, key, value, apply) {
    if (this.last[key] !== value) {
      this.last[key] = value;
      apply($(id), value);
    }
  }

  update(race, now = false) {
    const p = race.player;
    if (this.last.place !== p.place) {
      const b = $('place'),
        up = p.place < (this.last.place ?? 9);
      this.last.place = p.place;
      b.textContent = p.place;
      $('suffix').textContent = suffix(p.place);
      b.classList.remove('up');
      if (up && !now) {
        void b.offsetWidth;
        b.classList.add('up');
      }
    }
    this.set(
      'togo',
      'togo',
      Math.max(0, Math.ceil((RACE_M - p.d - 1) / 5) * 5),
      (e, v) => (e.textContent = word('metres', { n: v })),
    );
    this.set(
      'done',
      'done',
      Math.round((p.d / RACE_M) * 200) / 2,
      (e, v) => (e.style.transform = `translateX(${Math.min(0, v - 100)}%)`),
    );
    this.set('shoes', 'shoes', p.shoes, (e, v) => (e.textContent = v));
    this.set(
      'fill',
      'meter',
      p.sprinting ? p.sprinting / 2.8 : p.meter / METER,
      (e, v) => (e.style.strokeDashoffset = 100 - v * 100),
    );
    this.set('sprint', 'full', p.meter >= METER, (e, v) => e.classList.toggle('full', v));
    // Four lines fit on a phone: the first four, or the first three and the player.
    const show = race.order.slice(0, 4);
    if (!show.includes(p)) show[3] = p;
    for (const r of race.runners) {
      const at = show.indexOf(r),
        key = 'row' + r.id,
        v = at + ':' + r.place;
      if (this.last[key] === v) continue;
      this.last[key] = v;
      const li = this.rows[r.id];
      li.classList.toggle('out', at < 0);
      if (at >= 0) {
        li.style.transform = `translateY(${at * 28}px)`;
        li.children[0].textContent = r.place;
      }
    }
    if (now || (this.skip = (this.skip || 0) + 1) % 6 === 0)
      race.runners.forEach((r, i) => {
        const q = this.spot(r.d);
        this.dots[i].setAttribute('cx', q.x.toFixed(1));
        this.dots[i].setAttribute('cy', q.y.toFixed(1));
      });
  }

  // The course seen from above on the small map, with the same shape and the same way round as the real one.
  spot(d) {
    const p = place(d);
    const bend = Math.abs(p.x) > HALF,
      cx = 80 + Math.sign(p.x) * 38,
      r = 32;
    if (!bend) return { x: 80 + (p.x / HALF) * 38, y: 42 + Math.sign(p.z) * r };
    const a = Math.atan2(p.z, p.x - Math.sign(p.x) * HALF);
    return { x: cx + Math.cos(a) * r, y: 42 + Math.sin(a) * r };
  }

  toast(text, kind = '') {
    const t = $('toast'),
      p = document.createElement('p');
    p.className = kind;
    p.textContent = text;
    while (t.children.length > 1) t.firstChild.remove();
    t.append(p);
    setTimeout(() => p.remove(), 1250);
  }
  hint(text) {
    if (this.last.hint === text) return;
    this.last.hint = text;
    const h = $('hint');
    if (text) h.textContent = text;
    h.classList.toggle('on', !!text);
  }
  jumpNow(on) {
    this.set('jump', 'now', on, (e, v) => e.classList.toggle('now', v));
  }
  count(text) {
    const c = $('count');
    c.replaceChildren();
    if (!text) return;
    const s = document.createElement('span');
    s.textContent = text;
    if (text === word('go')) s.className = 'go';
    c.append(s);
  }
}
