// The five horses and their riders: one shared model, five coats and sets of silks, each moving to its own speed.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/three/loaders/GLTFLoader.js';
import { clone } from '../vendor/three/utils/SkeletonUtils.js';
import { film, painted, merge, box, ball, tube, canvasTexture } from './film.js';
import { place } from './track.js';
import { get, packed } from './fetching.js';
import { HOP } from './rules.js';

const DIR = 'assets/models/';
// How high a jump is drawn. The rules time the fence, so this can be as grand as it looks good.
export const RISE = 1.7;
const soft = (now, to, rate, dt) => now + (to - now) * (1 - Math.exp(-rate * dt));

export async function loadRunners(progress = () => {}) {
  const info = await get(DIR + 'runner.json', 'json');
  if (!info) return { info: null, make: n => new Runner(standIn(n), n, null) };
  const loader = new THREE.TextureLoader(),
    skin = async name => {
      const t = await loader.loadAsync(packed(DIR + name + '.webp')).catch(() => null);
      if (t) {
        t.colorSpace = THREE.SRGBColorSpace;
        t.flipY = false;
        t.anisotropy = 4;
      }
      progress(1 / 11);
      return t;
    };
  const [gltf, coats, silks] = await Promise.all([
    get(DIR + 'runner.glb')
      .then(data => new GLTFLoader().parseAsync(data, DIR))
      .then(g => (progress(1 / 11), g)),
    Promise.all([1, 2, 3, 4, 5].map(n => skin('coat-' + n))),
    Promise.all([1, 2, 3, 4, 5].map(n => skin('silks-' + n))),
  ]);
  return {
    info,
    make(n) {
      const model = clone(gltf.scene),
        look = { Horse: coats[n - 1] || coats[0], Rider: silks[n - 1] || silks[0] };
      model.traverse(o => {
        if (!o.isMesh) return;
        const rider = /rider/i.test(o.name) || /rider/i.test(o.parent?.name || '');
        o.material = film(
          new THREE.MeshLambertMaterial({ map: rider ? look.Rider : look.Horse, side: o.material.side }),
          { edge: 0.75, wrap: 0.4 },
        );
        o.castShadow = true;
        o.frustumCulled = false;
        (model.userData.skins ??= []).push(o.material);
      });
      return new Runner(model, n, info, gltf.animations);
    },
  };
}

let blob;
class Runner {
  constructor(model, n, info, clips = []) {
    this.n = n;
    this.info = info;
    this.group = new THREE.Group();
    this.lean = new THREE.Group();
    this.group.add(this.lean);
    this.lean.add(model);
    this.model = model;
    blob ??= new THREE.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      opacity: 0.42,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      map: canvasTexture(64, 64, (g, w) => {
        const G = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
        G.addColorStop(0, 'rgba(18,22,58,1)');
        G.addColorStop(0.5, 'rgba(18,22,58,.62)');
        G.addColorStop(1, 'rgba(18,22,58,0)');
        g.fillStyle = G;
        g.fillRect(0, 0, w, w);
      }),
    });
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 3.3).rotateX(-Math.PI / 2), blob);
    this.shadow.position.y = 0.03;
    this.group.add(this.shadow);
    this.mixer = new THREE.AnimationMixer(model);
    this.acts = {};
    for (const c of clips) {
      const a = this.mixer.clipAction(c);
      a.play();
      a.setEffectiveWeight(0);
      this.acts[c.name.toLowerCase()] = a;
    }
    this.w = { idle: 1, walk: 0, trot: 0, canter: 0, gallop: 0, jump: 0, hit: 0, cheer: 0, rear: 0 };
    this.phase = Math.random();
    this.mood = null;
    this.land = 9;
    this.hitT = 0;
    this.lift = 0;
    this.up = false;
    this.yaw = 0;
    this.tilt = 0;
    this.pitch = 0;
    this.hoofs = [];
    this.y = 0;
  }

  // A rival that comes between the camera and the player melts away instead of filling the screen.
  see(amount, dt) {
    this.seen = soft(this.seen ?? 1, amount, 10, dt);
    this.group.visible = this.seen > 0.03;
    for (const m of this.model.userData.skins || []) if (m.userData.fade) m.userData.fade.value = this.seen;
  }
  stride(name) {
    return this.info?.strideSpeed?.[name] ?? { walk: 1.4, trot: 3.2, canter: 5.5, gallop: 7.3 }[name];
  }
  play(mood) {
    this.mood = mood;
    if (this.acts[mood]) this.acts[mood].time = 0;
  }
  struck() {
    this.hitT = 1;
    if (this.acts.hit) this.acts.hit.time = 0;
  }

  // `s` is what the race says; `k` blends the last two race steps so motion stays smooth on any screen.
  update(dt, s, k = 1) {
    const d = s.prev.d + (s.d - s.prev.d) * k,
      x = s.prev.x + (s.x - s.prev.x) * k,
      y = s.prev.y + (s.y - s.prev.y) * k,
      p = place(d, x);
    this.p = p;
    this.y = y;
    this.at = { d, x, y, v: s.v, vx: s.vx };
    const turn = s.v > 0.5 ? Math.max(-0.42, Math.min(0.42, Math.atan2(s.vx, Math.max(s.v, 5)) * 0.8)) : 0;
    this.yaw = soft(this.yaw, -turn, 14, dt);
    this.tilt = soft(
      this.tilt,
      Math.max(-0.16, Math.min(0.16, s.vx * 0.022)) + (p.bend && s.v > 4 ? -0.06 : 0),
      9,
      dt,
    );
    this.group.position.set(p.x, 0, p.z);
    this.group.rotation.y = p.yaw + this.yaw;
    this.lean.rotation.z = this.tilt;
    // The clip lifts the horse a little; the rest is added here, with a moment of hang at the top.
    const arc = Math.min(1, y / HOP),
      own = this.acts.jump ? this.info?.jump?.height || 0 : 0,
      hang = Math.pow(arc, 0.8);
    this.lift = hang * RISE;
    this.lean.position.y = hang * (RISE - own);
    const t = s.air ? s.air.t / s.air.time : 1;
    this.pitch = soft(this.pitch, s.air ? -Math.cos(Math.PI * t) * 0.13 : 0, s.air ? 16 : 11, dt);
    this.lean.rotation.x = this.pitch;
    // The body stretches on the way up, then gives and springs back on landing.
    if (this.up && !s.air) this.land = 0;
    this.up = !!s.air;
    this.land += dt;
    const give = Math.exp(-6.5 * this.land) * Math.cos(this.land * 15),
      tall = 1 + (s.air ? 0.05 * Math.sin(Math.PI * Math.min(1, t * 1.6)) : -0.12 * give);
    this.lean.scale.set(1 / Math.sqrt(tall), tall, 1 / Math.sqrt(tall));
    this.shadow.scale.setScalar(1 - 0.38 * arc);
    this.animate(dt, s);
  }

  animate(dt, s) {
    if (!this.acts.gallop) return this.bounce(dt, s);
    const v = s.v,
      want = { idle: 0, walk: 0, trot: 0, canter: 0, gallop: 0, jump: 0, hit: 0, cheer: 0, rear: 0 };
    if (this.mood) want[this.mood] = 1;
    else if (v < 0.4) want.idle = 1;
    else if (v < 2.6) want.walk = 1;
    else if (v < 5) want.trot = 1;
    else if (v < 8.2) want.canter = 1;
    else want.gallop = 1;
    if (s.air) want.jump = 1;
    let sum = 0;
    for (const n in this.w) {
      this.w[n] = soft(this.w[n], want[n], n === 'jump' ? (want.jump ? 26 : 12) : 9, dt);
      sum += this.w[n];
    }
    const kick = Math.max(0, this.hitT) * 0.85;
    this.hitT -= dt / (this.acts.hit?.getClip().duration || 0.6);
    for (const n in this.acts) {
      const base = (this.w[n] || 0) / sum;
      this.acts[n].setEffectiveWeight(n === 'hit' ? kick : base * (1 - kick));
    }
    // Every gait shares one beat, so legs never cross over while one gait melts into the next.
    const lead = ['gallop', 'canter', 'trot', 'walk'].find(n => want[n]) || 'gallop',
      dur = n => this.acts[n].getClip().duration;
    const rate = Math.min(1.75, Math.max(0.5, v / this.stride(lead))) / dur(lead);
    const was = this.phase;
    this.phase = (this.phase + dt * rate) % 1;
    for (const n of ['walk', 'trot', 'canter', 'gallop'])
      if (this.acts[n]) this.acts[n].time = this.phase * dur(n);
    if (this.acts.jump) {
      const J = this.info.jump || { takeoff: 0.35, landing: 1.0 };
      if (s.air) this.jumpT = J.takeoff + (J.landing - J.takeoff) * Math.min(1, s.air.t / s.air.time);
      else this.jumpT = Math.min(dur('jump') - 0.001, (this.jumpT || 0) + dt);
      this.acts.jump.time = this.jumpT;
      // The gallop picks up on the stride the landing ends on, so the legs never skip.
      if (this.flying && !s.air && J.resumeGallopAt !== undefined)
        this.phase = (J.resumeGallopAt / dur('gallop')) % 1;
      this.flying = !!s.air;
    }
    for (const n of ['idle', 'cheer', 'rear'])
      if (this.acts[n]) this.acts[n].time = (this.acts[n].time + dt) % dur(n);
    if (this.acts.hit) this.acts.hit.time = Math.min(dur('hit') - 0.001, this.acts.hit.time + dt);
    this.mixer.update(0);
    this.hoofs = [];
    if (!s.air && v > 1.2) {
      const beats = this.info.hoofs?.[lead] || [0, 0.14, 0.28, 0.42];
      beats.forEach((b, i) => {
        const t = b / dur(lead);
        if ((was <= t && this.phase > t) || (this.phase < was && (t >= was || t < this.phase)))
          this.hoofs.push(i);
      });
    }
  }

  bounce(dt, s) {
    this.phase = (this.phase + dt * (0.4 + s.v * 0.2)) % 1;
    const a = this.phase * Math.PI * 2,
      g = Math.min(1, s.v / 9);
    this.model.position.y = Math.abs(Math.sin(a)) * 0.12 * g;
    this.model.rotation.x = Math.sin(a) * 0.07 * g + (s.air ? (s.air.t / s.air.time - 0.5) * 0.7 : 0);
    this.model.userData.legs?.forEach((l, i) => {
      l.rotation.x = Math.sin(a + [0, 0.7, Math.PI, Math.PI + 0.7][i]) * 0.75 * g;
    });
    this.hoofs = !s.air && s.v > 1 && Math.random() < dt * 9 ? [0] : [];
  }
}

// A simple stand-in, only seen if the real model cannot be loaded.
function standIn(n) {
  const coat = ['#b5552b', '#6b3a22', '#c9ccd6', '#2c2a30', '#4e2f20'][n - 1],
    silk = ['#2f55c8', '#1f9d55', '#ffd24a', '#8e44ad', '#5fb8f0'][n - 1],
    g = new THREE.Group();
  g.add(
    new THREE.Mesh(
      merge([
        ball(0.5, [0, 1.25, 0], coat, coat, [0.75, 0.85, 1.7]),
        ball(0.28, [0, 1.75, 0.95], coat, coat, [0.7, 1.5, 0.9]),
        ball(0.24, [0, 2.1, 1.35], coat, coat, [0.75, 0.75, 1.5]),
        ball(0.18, [0, 1.2, -1.05], '#2a1a14', '#2a1a14', [0.6, 2, 0.7]),
        ball(0.26, [0, 2.2, -0.1], silk, silk, [0.9, 1, 1.4]),
        ball(0.2, [0, 2.45, 0.3], '#ffffff', silk),
      ]),
      painted,
    ),
  );
  g.userData.legs = [
    [0.22, 0.65],
    [-0.22, 0.65],
    [0.22, -0.65],
    [-0.22, -0.65],
  ].map(([x, z]) => {
    const l = new THREE.Mesh(tube(0.1, 0.08, 1.1, [0, -0.5, 0], coat, '#2a1a14', 8), painted);
    l.position.set(x, 1.05, z);
    g.add(l);
    return l;
  });
  g.traverse(o => {
    o.castShadow = true;
  });
  return g;
}
