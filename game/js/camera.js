// The approved chase view: straight behind the player's horse, always centred and wholly in the picture, wider when it sprints.
import * as THREE from 'three';
import { place } from './track.js';

export const VIEW = {
  back: 8.6,
  high: 4.1,
  gateHigh: 5.6,
  focus: 1.35,
  ahead: 2.2,
  wide: 76,
  boostWide: 88,
  tallest: 50,
  shortest: 40,
  duck: 1.15,
  near: 1.3,
};
const ease = (now, to, rate, dt) => now + (to - now) * (1 - Math.exp(-rate * dt)),
  smooth = t => t * t * (3 - 2 * t);
const wrap = a => ((((a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;

// In a jump the camera stays down and even ducks, so the horse is seen to rise against the sky; following it up would hide the jump.
export class Chase {
  constructor(camera) {
    this.camera = camera;
    this.look = new THREE.Vector3();
    this.from = new THREE.Vector3();
    this.reset();
  }
  reset() {
    this.x = null;
    this.yaw = null;
    this.y = 0;
    this.fov = VIEW.wide;
    this.back = VIEW.back;
    this.shake = 0;
    this.roll = 0;
    this.dip = 0;
    this.air = 0;
    this.orbit = 0;
    this.t = 0;
  }
  jolt(n) {
    this.shake = Math.min(1, this.shake + n);
  }
  drop(n) {
    this.dip = Math.max(this.dip, n);
  }

  // The lens is set by the width of the screen, then kept inside a range so tall tablets and long phones both see the whole horse.
  lens(across, aspect) {
    const v =
      2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(across) / 2) / aspect) * THREE.MathUtils.RAD2DEG;
    return Math.max(VIEW.shortest, Math.min(VIEW.tallest, v));
  }

  follow(dt, r, start, fast) {
    this.t += dt;
    const p = place(r.d, r.x),
      cam = this.camera;
    if (this.x === null) {
      this.x = r.x;
      this.yaw = p.yaw;
    }
    this.x = ease(this.x, r.x, 13, dt);
    this.y = ease(this.y, (r.lift || 0) * 0.1, 8, dt);
    this.air = ease(this.air, r.air ? 1 : 0, r.air ? 9 : 6, dt);
    this.yaw += wrap(p.yaw - this.yaw) * (1 - Math.exp(-7 * dt));
    this.fov = ease(
      this.fov,
      VIEW.wide + (VIEW.boostWide - VIEW.wide) * Math.max(fast, r.air ? 0.45 : 0),
      fast || r.air ? 5 : 2.4,
      dt,
    );
    this.back = ease(this.back, VIEW.back + fast * 0.7 - (r.air ? VIEW.near : 0), r.air ? 5 : 3, dt);
    this.shake = Math.max(0, this.shake - dt * 2.4);
    this.dip = ease(this.dip, 0, 7, dt);
    this.roll = ease(this.roll, THREE.MathUtils.clamp(-r.vx * 0.0045, -0.035, 0.035), 6, dt);
    const c = place(r.d, this.x),
      tx = Math.sin(this.yaw),
      tz = Math.cos(this.yaw),
      g = smooth(Math.min(1, start)),
      high = VIEW.gateHigh + (VIEW.high - VIEW.gateHigh) * g - VIEW.duck * this.air,
      k = this.shake * this.shake,
      t = this.t;
    const bob = Math.sin(t * 13) * 0.022 * Math.min(1, r.v / 10);
    this.from.set(
      c.x - tx * this.back + tz * Math.sin(t * 61) * k * 0.16,
      high + this.y + bob - this.dip * 0.5 + Math.sin(t * 53) * k * 0.16,
      c.z - tz * this.back - tx * Math.sin(t * 61) * k * 0.16,
    );
    this.look.set(
      c.x + tx * VIEW.ahead,
      VIEW.focus + this.y + this.air * 0.55 - this.dip * 0.3,
      c.z + tz * VIEW.ahead,
    );
    cam.position.copy(this.from);
    cam.up.set(0, 1, 0);
    cam.lookAt(this.look);
    cam.rotateZ(this.roll);
    this.setLens(this.fov);
  }

  setLens(across) {
    const v = this.lens(across, this.camera.aspect);
    if (Math.abs(v - this.camera.fov) > 0.01) {
      this.camera.fov = v;
      this.camera.updateProjectionMatrix();
    }
  }

  // A slow turn round the horse for the opening and the winner's picture. The sweep stays in front, where the faces are.
  circle(
    dt,
    r,
    { from = 0.35, sweep = 0.5, dist = 4.6, high = 1.7, focus = 1.55, speed = 0.22, side = 0 } = {},
  ) {
    this.t += dt;
    this.orbit += dt * speed;
    const p = place(r.d, r.x),
      a = p.yaw + from + Math.sin(this.orbit) * sweep,
      cam = this.camera;
    cam.position.set(
      p.x + Math.sin(a) * dist,
      high + Math.sin(this.orbit * 0.8) * 0.12,
      p.z + Math.cos(a) * dist,
    );
    // `side` slides the horse off centre, so the words on the screen never cover it.
    const rx = Math.cos(a),
      rz = -Math.sin(a);
    this.look.set(p.x + rx * side, focus, p.z + rz * side);
    cam.position.x += rx * side;
    cam.position.z += rz * side;
    cam.up.set(0, 1, 0);
    cam.lookAt(this.look);
    this.setLens(56);
  }
}
