// Music, hooves, crowd and effects. Nothing plays before the first tap, as phones require.
import { get } from './fetching.js';

const DIR = 'assets/sound/';

const squeeze = (ctx, threshold, ratio, knee, attack, release) => {
  const c = ctx.createDynamicsCompressor();
  Object.entries({ threshold, ratio, knee, attack, release }).forEach(([k, v]) => (c[k].value = v));
  return c;
};

export class Sound {
  constructor(settings) {
    this.settings = settings;
    this.files = new Map();
    this.info = {};
    this.loops = {};
    this.ready = false;
  }

  async load(progress = () => {}) {
    const list = await get(DIR + 'sounds.json', 'json');
    if (!list) return progress(1);
    const all = Array.isArray(list)
      ? list
      : list.sounds || Object.entries(list).map(([name, v]) => ({ name, ...v }));
    await Promise.all(
      all.map(async s => {
        this.info[s.name] = s;
        const data = await get(DIR + s.file);
        if (data) this.files.set(s.name, data);
        progress(1 / all.length);
      }),
    );
  }

  // Called from a tap: opens the phone's sound output and unpacks the files.
  async start() {
    if (this.ctx) {
      if (this.ctx.state !== 'running') this.ctx.resume();
      return;
    }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    const ctx = (this.ctx = new C({ latencyHint: 'interactive' }));
    // A browser's compressor adds loudness of its own, so a limiter and a fixed step down follow it: a crash over the last music must not crackle.
    const even = squeeze(ctx, -12, 3, 8, 0.004, 0.2),
      limit = squeeze(ctx, -5, 20, 0, 0.001, 0.09);
    this.out = ctx.createGain();
    this.out.gain.value = 0.72;
    even.connect(limit);
    limit.connect(this.out);
    this.out.connect(ctx.destination);
    this.music = ctx.createGain();
    this.effects = ctx.createGain();
    this.music.connect(even);
    this.effects.connect(even);
    this.apply();
    ctx.resume();
    this.buffers = {};
    await Promise.all(
      [...this.files].map(async ([n, data]) => {
        try {
          this.buffers[n] = await ctx.decodeAudioData(data.slice(0));
        } catch {
          /* one bad file must not silence the rest */
        }
      }),
    );
    this.ready = true;
    for (const [n, o] of Object.entries(this.waiting || {})) this.loop(n, o);
    this.waiting = {};
  }

  apply() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.music.gain.setTargetAtTime(this.settings.music ? 0.75 : 0, t, 0.08);
    this.effects.gain.setTargetAtTime(this.settings.sound ? 1 : 0, t, 0.05);
  }

  play(name, { gain = 1, rate = 1, pan = 0, delay = 0 } = {}) {
    const b = this.buffers?.[name];
    if (!b || !this.settings.sound || this.ctx.state !== 'running') return;
    const c = this.ctx,
      s = c.createBufferSource(),
      g = c.createGain();
    s.buffer = b;
    s.playbackRate.value = rate;
    g.gain.value = gain * (this.info[name]?.gain ?? 1);
    s.connect(g);
    if (pan && c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      g.connect(p);
      p.connect(this.effects);
    } else g.connect(this.effects);
    s.start(c.currentTime + delay);
  }

  loop(name, { gain = 1, bus = 'effects', fade = 0.4, group = null } = {}) {
    if (!this.ready) {
      (this.waiting ??= {})[name] = { gain, bus, fade, group };
      return;
    }
    if (this.loops[name]) return this.level(name, gain, fade);
    const b = this.buffers[name],
      i = this.info[name] || {};
    if (!b) return;
    const c = this.ctx,
      s = c.createBufferSource(),
      g = c.createGain();
    s.buffer = b;
    s.loop = true;
    s.loopStart = i.loopStart || 0;
    s.loopEnd = i.loopEnd || b.duration;
    g.gain.value = 0;
    s.connect(g);
    g.connect(this[bus]);
    s.start(group || c.currentTime + 0.02, s.loopStart);
    this.loops[name] = { s, g, gain: i.gain ?? 1 };
    this.level(name, gain, fade);
  }
  // Two layers of the race music start on the same instant, so the last furlong can swell without missing a beat.
  layers(a, b) {
    if (!this.ready) {
      this.loop(a, { bus: 'music' });
      return;
    }
    const at = this.ctx.currentTime + 0.05;
    this.loop(a, { bus: 'music', gain: 1, group: at });
    this.loop(b, { bus: 'music', gain: 0, group: at });
  }
  level(name, gain, fade = 0.15) {
    const l = this.loops[name];
    if (l) l.g.gain.setTargetAtTime(gain * l.gain, this.ctx.currentTime, Math.max(0.01, fade / 3));
  }
  rate(name, r) {
    const l = this.loops[name];
    if (l) l.s.playbackRate.setTargetAtTime(r, this.ctx.currentTime, 0.1);
  }
  stop(name, fade = 0.4) {
    if (this.waiting) delete this.waiting[name];
    const l = this.loops[name];
    if (!l) return;
    delete this.loops[name];
    l.g.gain.setTargetAtTime(0, this.ctx.currentTime, fade / 3);
    l.s.stop(this.ctx.currentTime + fade * 2);
  }
  stopAll(fade = 0.4) {
    for (const n of Object.keys(this.loops)) this.stop(n, fade);
    this.waiting = {};
  }
  pause(on) {
    if (!this.ctx) return;
    on ? this.ctx.suspend() : this.ctx.resume();
  }
}
