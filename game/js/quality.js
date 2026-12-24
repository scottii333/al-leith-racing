// Starts from what the phone says it can do, then trims the picture if the race ever falls below a smooth pace.
const LEVELS = {
  low: {
    dpr: 1.25,
    smooth: false,
    shadows: false,
    trees: 70,
    shrubs: 60,
    tufts: 700,
    crowd: 2.6,
    leafDetail: 1,
    bits: 0.5,
  },
  medium: {
    dpr: 1.6,
    smooth: true,
    shadows: true,
    trees: 110,
    shrubs: 100,
    tufts: 1800,
    crowd: 1.8,
    leafDetail: 1,
    bits: 0.8,
  },
  high: {
    dpr: 2,
    smooth: true,
    shadows: true,
    trees: 150,
    shrubs: 140,
    tufts: 3400,
    crowd: 1.25,
    leafDetail: 1.5,
    bits: 1,
  },
};
export class Quality {
  constructor(asked) {
    const cores = navigator.hardwareConcurrency || 4,
      memory = navigator.deviceMemory || 4,
      small = Math.min(screen.width, screen.height) < 380;
    this.name = LEVELS[asked]
      ? asked
      : cores <= 4 || memory <= 3
        ? 'low'
        : cores >= 6 && memory >= 4 && !small
          ? 'high'
          : 'medium';
    Object.assign(this, LEVELS[this.name]);
    this.scale = 1;
    this.fixed = !!asked;
    this.slow = 0;
    this.count = 0;
    this.sum = 0;
    this.log = [];
  }
  ratio() {
    return Math.max(0.8, Math.min(devicePixelRatio || 1, this.dpr) * this.scale);
  }
  // True when something was turned down and the picture has to be set up again.
  watch(dt, racing) {
    if (!racing || dt <= 0 || dt > 0.09) return false;
    this.sum += dt;
    this.count++;
    if (this.count < 45) return false;
    const mean = this.sum / this.count;
    this.sum = this.count = 0;
    this.log.push(+(1 / mean).toFixed(1));
    if (this.fixed) return false;
    this.slow = mean > 1 / 50 ? this.slow + 1 : 0;
    if (this.slow < 2) return false;
    this.slow = 0;
    if (this.scale > 0.75) this.scale -= 0.15;
    else if (this.shadows) this.shadows = false;
    else if (this.scale > 0.55) this.scale -= 0.1;
    else return false;
    return true;
  }
}
