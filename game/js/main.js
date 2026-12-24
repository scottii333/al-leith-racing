// Puts the game together: loading, the menu, the countdown, the race and the result.
import * as THREE from 'three';
import { Race, STEP, METER, KINDS } from './rules.js';
import { RACE_M, LANES, laneX, laneOf, place } from './track.js';
import { LOOK } from './film.js';
import { buildGround } from './ground.js';
import { buildSky } from './sky.js';
import { buildScenery, wind, cheer } from './scenery.js';
import { Pieces } from './pieces.js';
import { Effects } from './effects.js';
import { Chase } from './camera.js';
import { loadRunners } from './runners.js';
import { Sound } from './sound.js';
import { Hud, silk, clock } from './hud.js';
import { Quality } from './quality.js';
import { packed } from './fetching.js';
import { inApp, store, tell } from './host.js';
import { speak, word, placeName, nameOf, rtl } from './words.js';

speak();

const $ = id => document.getElementById(id),
  ask = new URLSearchParams(location.search);
const settings = { music: true, sound: true, buzz: true, ...store.get('settings', {}) };
const buzz = pattern => {
  if (settings.buzz) navigator.vibrate?.(pattern);
};

const quality = new Quality(ask.get('quality'));
const renderer = new THREE.WebGLRenderer({
  canvas: $('view'),
  antialias: quality.smooth,
  powerPreference: 'high-performance',
  stencil: false,
});
const TONES = {
  aces: [THREE.ACESFilmicToneMapping, 1.18],
  neutral: [THREE.NeutralToneMapping, 0.92],
  agx: [THREE.AgXToneMapping, 1.5],
};
[renderer.toneMapping, renderer.toneMappingExposure] = TONES[ask.get('tone')] || TONES.aces;
renderer.shadowMap.enabled = quality.shadows;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(),
  camera = new THREE.PerspectiveCamera(45, 2, 0.3, 1300),
  chase = new Chase(camera),
  hud = new Hud(),
  sound = new Sound(settings);
const sun = new THREE.DirectionalLight(LOOK.sun, 3.1),
  sky = new THREE.HemisphereLight(LOOK.sky, LOOK.bounce, 1.75);
sun.castShadow = quality.shadows;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.radius = 3;
sun.shadow.bias = -0.0008;
sun.shadow.normalBias = 0.05;
sun.shadow.intensity = 0.72;
Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 20, bottom: -20, near: 1, far: 120 });
scene.add(sun, sun.target, sky);

let world,
  pieces,
  effects,
  runners,
  race,
  state = 'loading',
  clockT = 0,
  left = 0,
  slow = 1,
  races = store.get('races', 0),
  wins = store.get('wins', 0),
  show,
  taught = store.get('taught', false),
  lastCount = -1,
  held = null;

function size() {
  const w = innerWidth,
    h = innerHeight,
    turned = h > w * 1.02,
    s = $('stage');
  s.classList.toggle('turned', turned);
  s.style.width = (turned ? h : w) + 'px';
  s.style.height = (turned ? w : h) + 'px';
  size.turned = turned;
  renderer.setPixelRatio(quality.ratio());
  renderer.setSize(turned ? h : w, turned ? w : h, false);
  camera.aspect = turned ? h / w : w / h;
  camera.updateProjectionMatrix();
}

const image = src =>
  new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = src;
  });
async function load() {
  let done = 0;
  const step = part => share => {
    done += share * part;
    $('loaded').style.transform = `translateX(${Math.min(0, done * 100 - 100)}%)`;
  };
  // The logo is drawn before the heavy work starts, or its place stays an empty circle.
  await $('loading')
    .querySelector('img')
    .decode()
    .catch(() => null);
  await new Promise(ok => requestAnimationFrame(() => setTimeout(ok)));
  const [logo] = await Promise.all([
    image(packed('assets/logo.png')),
    document.fonts?.load('700 40px Fraunces').catch(() => null),
  ]);
  step(0.1)(1);
  buildGround(scene, quality);
  world = { ...buildSky(scene, quality), ...buildScenery(scene, quality, logo) };
  step(0.2)(1);
  pieces = new Pieces(scene, quality);
  effects = new Effects(scene);
  effects.amount = quality.bits;
  const [kit] = await Promise.all([loadRunners(step(0.4)), sound.load(step(0.3))]);
  runners = [1, 2, 3, 4, 5].map(n => {
    const r = kit.make(n);
    scene.add(r.group);
    return r;
  });
  // Screen readers must not offer the buttons while the loading picture still covers them.
  size();
  $('title').inert = true;
  menu();
  renderer.compile(scene, camera);
  $('title').inert = false;
  $('loading').classList.add('gone');
  setTimeout(() => ($('loading').hidden = true), 600);
}

// ---------- what is on screen

const screens = ['title', 'help', 'settings', 'result', 'hud'];
function open(...names) {
  for (const s of screens) $(s).hidden = !names.includes(s);
}

// The menu shows Miss Yechance on the home straight, with the stand behind her.
function pose(d, x, extra = {}) {
  return { d, x, y: 0, v: 0, vx: 0, air: null, prev: { d, x, y: 0 }, ...extra };
}
function menu() {
  state = 'menu';
  race = null;
  pieces.load({ rows: [] });
  world.stalls.open(0);
  chase.reset();
  cheer.value = 0.15;
  open('title');
  slow = 1;
  show = pose(566, 1.2);
  runners.forEach((r, i) => {
    r.mood = 'idle';
    r.group.visible = i === 0;
  });
  const best = store.get('best', null);
  $('best').textContent = best ? word('best', { t: clock(best) }) : '';
  sound.stopAll();
  sound.loop('music-menu', { bus: 'music' });
  sound.loop('crowd-loop', { gain: 0.35 });
}

function begin() {
  race = new Race({ seed: races, auto: bot, level: 1 + Math.min(0.03, wins * 0.005) });
  races++;
  store.set('races', races);
  pieces.load(race);
  pieces.update(0, 0);
  hud.setup(race);
  runners.forEach(r => {
    r.mood = null;
    r.group.visible = true;
  });
  chase.reset();
  cheer.value = 0;
  slow = 1;
  left = 0;
  state = 'count';
  clockT = -4.6;
  lastCount = -1;
  world.stalls.open(0);
  open('hud');
  hud.root.classList.add('off');
  hud.count('');
  held = null;
  sound.stop('music-menu');
  sound.play('sting-ready');
  sound.loop('crowd-loop', { gain: 0.5 });
  sound.loop('wind-loop', { gain: 0 });
}

function countdown(dt) {
  clockT += dt;
  const n = Math.ceil(-clockT);
  if (n !== lastCount && n <= 3 && n >= 1) {
    hud.count(String(n));
    sound.play('count-beep');
    buzz(15);
    hud.root.classList.remove('off');
  }
  lastCount = n;
  if (clockT >= 0) {
    state = 'race';
    race.go();
    hud.count(word('go'));
    setTimeout(() => hud.count(''), 900);
    sound.play('count-go');
    sound.play('gate-open');
    buzz(40);
    sound.layers('music-race', 'music-race-final');
  }
}

function result() {
  state = 'result';
  const p = race.player,
    won = p.place === 1,
    best = store.get('best', null),
    record = !best || p.finish < best;
  if (won) store.set('wins', ++wins);
  if (record) store.set('best', p.finish);
  $('resPlace').textContent = placeName(p.place);
  $('resPlace').className = 'resPlace' + (won ? ' first' : '');
  $('resLine').replaceChildren(
    ...[
      clock(p.finish),
      record ? word('record') : word('bestWas', { t: clock(best) }),
      word('shoes', { n: p.shoes }),
    ].map(t => Object.assign(document.createElement('span'), { textContent: t })),
  );
  // A rival still running is given the time it is on course for.
  const list = race.order
    .map(r => ({ r, t: r.finish ?? race.t + (RACE_M - r.d) / Math.max(8, r.v) }))
    .sort((a, b) => a.t - b.t);
  $('board').replaceChildren(
    ...list.map(({ r, t }, i) => {
      const li = document.createElement('li');
      li.className = r.player ? 'me' : '';
      li.innerHTML = `<b></b>${silk(r.id)}<span></span><time></time>`;
      li.children[0].textContent = i + 1;
      li.children[2].textContent = nameOf(r);
      li.children[3].textContent = clock(t);
      return li;
    }),
  );
  open('result');
}

// ---------- what the race says happened

const TOAST = {
  boost: 'good',
  ring: 'good',
  carrot: 'good',
  mud: 'bad',
  barrels: 'bad',
  hay: 'bad',
  clip: 'bad',
};
function happened({ type, runner: r, piece, extra }) {
  if (!r) return;
  const mine = r.player,
    me = race.player,
    near = 1 - Math.min(1, Math.abs(r.d - me.d) / 26),
    view = runners[r.id],
    p = view.p || place(r.d, r.x),
    pan = (r.x - me.x) / 8,
    g = mine ? 1 : near * 0.35;
  const at = piece ? place(piece.d, laneX(piece.lane)) : p;
  if (mine && TOAST[type]) hud.toast(word(type), TOAST[type]);
  switch (type) {
    case 'lane':
      if (mine) sound.play('lane', { pan: extra * 0.4 });
      break;
    case 'boost':
      sound.play('boost', { gain: g, pan });
      effects.sparkle(p.x, 0.6, p.z, ['#9ff4ff', '#ffffff', '#5fd4ff'], mine ? 18 : 8, 4);
      if (mine) buzz(25);
      break;
    case 'ring':
      sound.play('ring', { gain: g, pan });
      effects.sparkle(at.x, 1.8, at.z, ['#bff6ff', '#ffffff', '#ffe27a'], mine ? 30 : 10, 5);
      if (mine) buzz(30);
      break;
    case 'carrot':
      sound.play('carrot', { gain: g, pan });
      effects.sparkle(at.x, 1.3, at.z, ['#ffb35c', '#ff8a2a', '#b8f28a'], 16, 4);
      if (mine) buzz(20);
      break;
    case 'shoe': {
      const s = place(piece.d + extra * 1.7, laneX(piece.lane));
      effects.sparkle(s.x, 1.2, s.z, undefined, mine ? 9 : 4, 3);
      if (mine) {
        sound.play('shoe-' + (extra + 1));
        buzz(8);
      }
      break;
    }
    case 'meter':
      if (mine) {
        sound.play('boost-full');
        hud.toast(word('ready'), 'good');
        buzz([15, 40, 15]);
      }
      break;
    case 'sprint':
      sound.play('big-boost', { gain: g });
      effects.sparkle(p.x, 1.4, p.z, ['#ffd24a', '#ff9f43', '#ffffff'], mine ? 34 : 12, 6);
      if (mine) {
        chase.jolt(0.25);
        buzz(50);
      }
      break;
    case 'jump':
      sound.play('jump', { gain: g, pan });
      if (near > 0.2) effects.leap(p, r.v);
      if (mine) {
        sound.play('hoof-land', { gain: 0.45, rate: 1.25 });
        buzz(12);
      }
      break;
    case 'land':
      sound.play('hoof-land', { gain: g, pan });
      mine ? effects.thump(p, r.v) : effects.land(p.x, p.z);
      if (mine) {
        sound.play('hoof-land', { gain: 0.8, rate: 0.78, delay: 0.09 });
        chase.drop(1);
        chase.jolt(0.38);
        buzz([28, 40, 18]);
      }
      break;
    case 'clear':
      if (mine && extra) {
        hud.toast(word('perfect'), 'good');
        sound.play('overtake');
        effects.sparkle(p.x, 1.8, p.z, ['#ffffff', '#b8f28a', '#ffe27a'], 14, 4);
      }
      break;
    case 'hay':
    case 'barrels':
    case 'clip':
    case 'mud': {
      const S = { hay: 'hit-hay', barrels: 'hit-barrel', clip: 'clip', mud: 'mud' }[type];
      sound.play(S, { gain: g, pan });
      if (type !== 'mud') {
        pieces.hit(piece, r);
        view.struck();
      }
      const C = {
        hay: ['#ffd97a', '#e8b44f', '#fff0b8'],
        barrels: ['#ffffff', '#ff4b57', '#ffd24a'],
        clip: ['#4caf3e', '#86d24b', '#ffffff'],
        mud: ['#6b3f22', '#8a5a34', '#543018'],
      }[type];
      effects.burst(
        at.x,
        type === 'mud' ? 0.3 : 0.9,
        at.z,
        at,
        r.v,
        C,
        mine ? 26 : 10,
        type === 'mud' ? 'dot' : 'chip',
        type === 'hay' ? 0.2 : 0.16,
      );
      if (mine) {
        chase.jolt(type === 'mud' ? 0.35 : 0.8);
        sound.play('crowd-ooh', { gain: 0.6 });
        buzz(type === 'mud' ? 40 : [60, 30, 30]);
      }
      break;
    }
    case 'bump':
      if (mine || extra?.player) {
        sound.play('hoof-land', { gain: 0.5 });
        chase.jolt(0.3);
        buzz(15);
      }
      break;
    case 'overtake':
      sound.play('overtake');
      break;
    case 'finish':
      if (mine) crossed(r);
      break;
  }
}
function crossed(r) {
  const won = r.place === 1;
  slow = 0.3;
  left = 0;
  state = 'finish';
  hud.root.classList.add('off');
  hud.hint('');
  cheer.value = 1;
  const p = place(RACE_M, 0);
  sound.stop('music-race', 0.5);
  sound.stop('music-race-final', 0.5);
  sound.stop('wind-loop');
  sound.play('crowd-cheer');
  sound.play(won ? 'sting-win' : 'sting-finish', { delay: 0.25 });
  buzz(won ? [40, 60, 40, 60, 90] : 40);
  if (won)
    for (const x of [-5, 0, 5]) {
      const c = place(RACE_M + 3, x);
      effects.confetti(c.x, 5, c.z, 60);
    }
}

// ---------- hints for a first race

function coach() {
  const p = race.player,
    row = race.rows[p.next];
  let text = '',
    now = false;
  if (row && p.finish === null) {
    const piece = row.pieces[laneOf(p.x)],
      gap = piece.d - p.d - 1;
    now = KINDS[piece.kind].jump && !piece.used && !p.air && gap > 0.8 && gap < p.v * 0.62;
    if (!taught) {
      if (now) text = word('jump');
      else if (race.t > 1 && p.d < 50) text = word('pick');
    }
  }
  hud.jumpNow(!!now);
  hud.hint(text);
  if (!taught && p.d > 330) {
    taught = true;
    store.set('taught', true);
  }
}

// ---------- every frame

let before = 0,
  rest = 0,
  fast = 0,
  hang = 1;
function frame(t) {
  requestAnimationFrame(frame);
  if (window.alrGame.still) {
    before = t;
    return;
  }
  const raw = Math.min(0.1, (t - before) / 1000 || 0);
  before = t;
  if (state === 'loading' || held) {
    if (held) renderer.render(scene, camera);
    return;
  }
  if (quality.watch(raw, state === 'race')) {
    size();
    renderer.shadowMap.enabled = sun.castShadow = quality.shadows;
    effects.amount = quality.bits;
  }
  tick(Math.min(raw, 0.05));
  renderer.render(scene, camera);
}

function tick(raw) {
  // Time stretches a little at the top of the player's jump, so the flight can be seen and enjoyed.
  const leap = state === 'race' && race?.player.air;
  hang +=
    ((leap ? 1 - 0.34 * Math.sin(Math.PI * Math.min(1, leap.t / leap.time)) : 1) - hang) *
    Math.min(1, raw * 14);
  const dt = raw * slow * hang;
  wind.value += raw;
  for (const b of world.balloons) {
    b.position.y = b.userData.y + Math.sin(wind.value * 0.35 + b.userData.phase) * 3;
    b.rotation.y += raw * 0.05;
  }
  if (!race) {
    runners[0].update(raw, show);
    chase.circle(raw, show, {
      from: 0.82,
      sweep: 0.3,
      dist: 4.5,
      high: 1.95,
      focus: 1.62,
      side: rtl ? 1.45 : -1.45,
    });
    light(runners[0].p);
    effects.update(raw);
    return;
  }

  if (state === 'count') countdown(raw);
  rest += dt;
  let steps = 0;
  while (rest >= STEP && steps++ < 8) {
    race.step();
    rest -= STEP;
    for (const e of race.drain()) happened(e);
  }
  if (steps > 8) rest = 0;
  const k = rest / STEP,
    me = race.player;
  runners.forEach((r, i) => {
    const s = race.runners[i];
    r.update(dt, s, k);
    if (r.hoofs.length && Math.abs(s.d - me.d) < 24)
      for (const h of r.hoofs) {
        const near = 1 - Math.abs(s.d - me.d) / 24;
        sound.play('hoof-' + (1 + Math.floor(Math.random() * 6)), {
          gain: s.player ? 0.5 : near * near * 0.16,
          rate: 0.92 + Math.random() * 0.16,
          pan: (s.x - me.x) / 9,
        });
        effects.hoof(
          r.p.x - r.p.tz * (h % 2 ? 0.2 : -0.2) + r.p.tx * (h > 1 ? 0.9 : -0.9),
          r.p.z + r.p.tx * (h % 2 ? 0.2 : -0.2) + r.p.tz * (h > 1 ? 0.9 : -0.9),
          r.p,
          s.v,
        );
      }
  });
  runners.forEach((r, i) => {
    if (i) {
      const back = me.d - race.runners[i].d,
        side = Math.abs(race.runners[i].x - me.x);
      r.see(state === 'race' && back > 3.4 && back < 13 && side < 2.2 ? 0 : 1, raw);
    }
  });
  const v = runners[0].at;
  fast += (Math.max(0, Math.min(1, (me.pace - 1) / 0.35)) - fast) * Math.min(1, raw * 5);
  if (state === 'count') world.stalls.open(0);
  else {
    world.stalls.open(race.t / 0.28);
    world.stalls.fade(1 - (race.t - 0.3) / 0.35);
  }

  if (state === 'count' && clockT < -3) flyBy(clockT + 4.6);
  else if (state === 'finish' || state === 'result') ending(raw, v);
  else
    chase.follow(
      raw * slow,
      { ...me, ...v, lift: runners[0].lift },
      state === 'count' ? 0 : race.t / 1.6,
      fast,
    );

  if (state === 'race') {
    hud.update(race);
    coach();
    sound.level('wind-loop', Math.min(1, v.v / 16) * 0.7);
    const last = me.d > RACE_M - 170;
    const hush = me.air ? 0.45 : 1,
      quick = me.air ? 0.25 : 0.5;
    sound.level('music-race', last ? 0 : hush, last ? 0.9 : quick);
    sound.level('music-race-final', last ? hush : 0, last ? 0.9 : quick);
    sound.level('crowd-loop', 0.3 + 0.7 * Math.max(0, Math.min(1, (me.d - 330) / 160)));
    cheer.value = Math.max(0, Math.min(1, (me.d - 380) / 160));
  }
  effects.wind(
    dt,
    runners[0].p,
    runners[0].lift * 0.6,
    v.v,
    state === 'race' ? Math.max(fast, me.air ? 0.75 : 0) : 0,
  );
  effects.update(dt);
  pieces.update(dt, v.d);
  light(runners[0].p);
}

// Before the count the camera glides past the five faces in the stalls, then settles behind the player.
const a = new THREE.Vector3(),
  b = new THREE.Vector3();
function flyBy(t) {
  const u = Math.min(1, t / 1.6),
    e = u * u * (3 - 2 * u),
    p = place(5.6 - e * 0.5, -7.4 + e * 9.2),
    q = place(0.9, -4.6 + e * 4.9);
  camera.position.set(p.x, 2.75, p.z);
  camera.up.set(0, 1, 0);
  camera.lookAt(b.set(q.x, 1.95, q.z));
  chase.setLens(62);
}
function ending(raw, v) {
  left += raw;
  slow = Math.min(1, slow + raw * 0.32);
  const won = race.player.place === 1;
  if (left < 1.5) chase.follow(raw * slow, { ...race.player, ...v }, 1, 0);
  else {
    runners[0].mood = won && race.player.v < 4.2 ? 'cheer' : null;
    chase.circle(raw, v, {
      from: 0.6,
      sweep: 0.3,
      dist: 5.6,
      high: 1.9,
      focus: 1.6,
      side: rtl ? 1.5 : -1.5,
      speed: 0.3,
    });
  }
  if (won && Math.random() < raw * 5) {
    const c = place(v.d + 3, v.x + (Math.random() - 0.5) * 8);
    effects.confetti(c.x, 6, c.z, 10);
  }
  if (state === 'finish' && left > 2.6) result();
}

function light(p) {
  sun.target.position.set(p.x + p.tx * 5, 0, p.z + p.tz * 5);
  sun.position.copy(sun.target.position).addScaledVector(LOOK.sunFrom, 60);
  sun.target.updateMatrixWorld();
}

// ---------- the player's hands

const act = {
  left: () => race?.steer(race.player, -1),
  right: () => race?.steer(race.player, 1),
  jump: () => race && state === 'race' && race.jump(race.player),
  sprint: () => race && state === 'race' && race.sprint(race.player),
};
function press(id, run) {
  const e = $(id);
  e.addEventListener('pointerdown', ev => {
    ev.preventDefault();
    e.classList.add('down');
    sound.start();
    run();
  });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave'])
    e.addEventListener(n, () => e.classList.remove('down'));
  e.addEventListener('click', ev => {
    if (ev.detail === 0) run();
  });
}
press('in', act.left);
press('out', act.right);
press('jump', act.jump);
press('sprint', act.sprint);

let swipe = null;
const view = $('view');
view.addEventListener('pointerdown', e => {
  swipe = { x: e.clientX, y: e.clientY };
  sound.start();
});
view.addEventListener('pointermove', e => {
  if (!swipe) return;
  let x = e.clientX - swipe.x,
    y = e.clientY - swipe.y;
  if (size.turned) [x, y] = [y, -x];
  if (Math.max(Math.abs(x), Math.abs(y)) < 26) return;
  if (Math.abs(x) > Math.abs(y)) {
    x > 0 ? act.right() : act.left();
    swipe = { x: e.clientX, y: e.clientY };
  } else {
    if (y < 0) act.jump();
    swipe = null;
  }
});
for (const n of ['pointerup', 'pointercancel']) view.addEventListener(n, () => (swipe = null));
addEventListener('keydown', e => {
  if (e.repeat) return;
  const k = {
    ArrowLeft: act.left,
    KeyA: act.left,
    ArrowRight: act.right,
    KeyD: act.right,
    ArrowUp: act.jump,
    KeyW: act.jump,
    Space: act.jump,
    ShiftLeft: act.sprint,
    ShiftRight: act.sprint,
    KeyE: act.sprint,
    Enter: act.sprint,
    Escape: () => (held ? resume() : stop()),
  }[e.code];
  if (k && race && document.activeElement?.tagName !== 'BUTTON') {
    e.preventDefault();
    k();
  }
});
addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('gesturestart', e => e.preventDefault());

const tap = (id, run) =>
  $(id).addEventListener('click', () => {
    sound.start().then?.(() => {});
    sound.play('tap');
    buzz(8);
    run();
  });
// The app already fills the screen and turns the phone; only a browser has to be asked.
function wide() {
  if (inApp) return;
  const d = document.documentElement;
  if (matchMedia('(pointer: coarse)').matches && d.requestFullscreen && !document.fullscreenElement)
    d.requestFullscreen({ navigationUI: 'hide' })
      .then(() => screen.orientation?.lock?.('landscape'))
      .catch(() => {});
}
let after = 'title';
tap('play', () => {
  wide();
  begin();
});
tap('again', begin);
tap('home', menu);
tap('how', () => {
  after = 'title';
  open('help');
});
tap('options', () => {
  after = 'title';
  $('pauseRow').hidden = true;
  $('settingsTitle').textContent = word('settings');
  $('resume').textContent = word('done');
  open('settings');
});
for (const c of document.querySelectorAll('[data-close]'))
  c.addEventListener('click', () => {
    sound.play('tap');
    held ? resume() : open(after);
  });
function stop() {
  if (!race || held || !['race', 'count'].includes(state)) return;
  held = state;
  $('pauseRow').hidden = false;
  $('settingsTitle').textContent = word('paused');
  $('resume').textContent = word('resume');
  open('hud', 'settings');
  sound.pause(true);
}
function resume() {
  if (!held) return;
  held = null;
  before = performance.now();
  open('hud');
  sound.pause(false);
}
function quit() {
  held = null;
  sound.pause(false);
  menu();
}
tap('pause', stop);
tap('quit', quit);
tap('again2', () => {
  held = null;
  sound.pause(false);
  sound.stopAll(0.1);
  begin();
});
for (const k of ['music', 'sound', 'buzz']) {
  $(k).checked = settings[k];
  $(k).addEventListener('change', e => {
    settings[k] = e.target.checked;
    store.set('settings', settings);
    sound.apply();
  });
}
$('buzzRow').hidden = !navigator.vibrate;
function away(gone) {
  if (gone) {
    stop();
    sound.pause(true);
  } else if (!held) sound.pause(false);
}
document.addEventListener('visibilitychange', () => away(document.hidden));
// One step back, for the phone's own Back button: close a sheet, pause a race, go to the menu, then leave the game.
function back() {
  if (held) quit();
  else if (!$('help').hidden || !$('settings').hidden) open(after);
  else if (state === 'race' || state === 'count') stop();
  else if (state === 'menu') leave();
  else if (state !== 'loading') menu();
  else leave();
}
// The app knows the notch and the phone's own bar better than a page does on Android.
function room(...sides) {
  ['t', 'r', 'b', 'l'].forEach((n, i) =>
    document.documentElement.style.setProperty(
      '--' + n,
      `max(env(safe-area-inset-${['top', 'right', 'bottom', 'left'][i]}, 0px), ${+sides[i] || 0}px)`,
    ),
  );
}
function leave() {
  sound.stopAll(0.1);
  sound.pause(true);
  tell('close');
}
for (const e of document.querySelectorAll('.leave')) {
  e.hidden = !inApp;
  e.addEventListener('click', leave);
}
addEventListener('resize', size);
size();

const bot = ask.has('auto')
  ? ({ good: { err: 0.05, late: 0.05 }, average: { err: 0.25, late: 0.25 }, none: null }[ask.get('auto')] ?? {
      err: 0,
      late: 0,
    })
  : null;
// Lets the tests read the race and step it by hand; it changes nothing for a player.
window.alrGame = {
  still: false,
  back,
  away,
  room,
  THREE,
  scene,
  camera,
  renderer,
  quality,
  chase,
  act,
  begin,
  menu,
  tick,
  get race() {
    return race;
  },
  get state() {
    return state;
  },
  get runners() {
    return runners;
  },
  get pieces() {
    return pieces;
  },
  get sound() {
    return sound;
  },
};
load()
  .then(() => {
    requestAnimationFrame(frame);
    tell('ready');
  })
  .catch(e => {
    console.error(e);
    $('problem').textContent = word('problem');
    tell('problem');
  });
