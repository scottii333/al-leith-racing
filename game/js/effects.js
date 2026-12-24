// Small moving bits: turf kicked up by hooves, sparkles, straw, mud, confetti and the wind lines of a boost.
import * as THREE from 'three';
import { canvasTexture } from './film.js';

const MAX = 520,
  SHAPES = { puff: 0, star: 1, chip: 2, dot: 3 };
const pick = a => a[Math.floor(Math.random() * a.length)],
  spread = n => (Math.random() - 0.5) * 2 * n;

export class Effects {
  constructor(scene) {
    this.at = new Float32Array(MAX * 3);
    this.look = new Float32Array(MAX * 4);
    this.tint = new Float32Array(MAX * 4);
    this.bits = [];
    this.color = new THREE.Color();
    const g = new THREE.InstancedBufferGeometry(),
      q = new THREE.PlaneGeometry(1, 1);
    g.index = q.index;
    g.setAttribute('position', q.attributes.position);
    g.setAttribute('uv', q.attributes.uv);
    for (const [name, arr, n] of [
      ['at', this.at, 3],
      ['look', this.look, 4],
      ['tint', this.tint, 4],
    ]) {
      const a = new THREE.InstancedBufferAttribute(arr, n);
      a.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(name, a);
    }
    const atlas = canvasTexture(256, 64, c => {
      const G = c.createRadialGradient(32, 32, 0, 32, 32, 31);
      G.addColorStop(0, 'rgba(255,255,255,1)');
      G.addColorStop(0.5, 'rgba(255,255,255,.75)');
      G.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = G;
      c.fillRect(0, 0, 64, 64);
      c.fillStyle = '#fff';
      c.translate(96, 32);
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.283,
          r = i % 2 ? 7 : 30;
        c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      c.fill();
      c.translate(-96, -32);
      c.beginPath();
      c.roundRect(134, 14, 52, 36, 9);
      c.fill();
      c.beginPath();
      c.arc(224, 32, 28, 0, 7);
      c.fill();
    });
    this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { atlas: { value: atlas } },
        vertexShader: `attribute vec3 at; attribute vec4 look, tint; varying vec2 v; varying vec4 c;
        void main(){ vec4 p = viewMatrix * vec4(at,1.0); float s = sin(look.y), k = cos(look.y); vec2 q = position.xy * look.x * vec2(1.0, look.w); p.xy += mat2(k,s,-s,k) * q; gl_Position = projectionMatrix * p; v = vec2((uv.x + look.z) / 4.0, uv.y); c = tint; }`,
        fragmentShader: `uniform sampler2D atlas; varying vec2 v; varying vec4 c; void main(){ float a = texture2D(atlas, v).a * c.a; if (a < 0.01) discard; gl_FragColor = vec4(c.rgb, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    scene.add(this.mesh);
    this.streaks = this.makeStreaks(scene);
    this.amount = 1;
  }

  add(o) {
    if (this.bits.length >= MAX) this.bits.shift();
    this.bits.push({
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      size: 0.3,
      grow: 0,
      spin: 0,
      turn: Math.random() * 6,
      drag: 1,
      fall: 0,
      life: 1,
      age: 0,
      shape: 'puff',
      color: '#fff',
      alpha: 1,
      flip: 0,
      ...o,
    });
  }
  many(n, make) {
    for (let i = Math.round(n * this.amount); i > 0; i--) this.add(make());
  }

  hoof(x, z, f, speed) {
    this.many(1.4, () => ({
      x: x + spread(0.15),
      y: 0.08,
      z: z + spread(0.15),
      vx: -f.tx * speed * 0.1 + spread(0.5),
      vy: 0.7 + Math.random() * 0.8,
      vz: -f.tz * speed * 0.1 + spread(0.5),
      size: 0.35,
      grow: 1.5,
      life: 0.55,
      color: pick(['#d9e8a8', '#c6dc93', '#e6dcb4']),
      alpha: 0.38,
      drag: 2,
    }));
    this.many(1.6, () => ({
      x,
      y: 0.1,
      z,
      vx: -f.tx * speed * 0.22 + spread(1.2),
      vy: 2 + Math.random() * 2.4,
      vz: -f.tz * speed * 0.22 + spread(1.2),
      size: 0.08 + Math.random() * 0.1,
      life: 0.6,
      fall: 11,
      spin: spread(12),
      shape: 'chip',
      color: pick(['#3f8f2e', '#5bb23a', '#7a4f2c', '#8a5c35']),
    }));
  }
  // The push of a jump: turf thrown back from the hind feet, and a low ring of dust.
  leap(p, speed) {
    this.many(16, () => ({
      x: p.x - p.tx * 0.9 + spread(0.35),
      y: 0.12,
      z: p.z - p.tz * 0.9 + spread(0.35),
      vx: -p.tx * speed * (0.1 + Math.random() * 0.35) + spread(1.4),
      vy: 2.6 + Math.random() * 3.4,
      vz: -p.tz * speed * (0.1 + Math.random() * 0.35) + spread(1.4),
      size: 0.1 + Math.random() * 0.14,
      life: 0.8,
      fall: 10,
      spin: spread(12),
      shape: 'chip',
      color: pick(['#3f8f2e', '#5bb23a', '#7a4f2c', '#8a5c35']),
    }));
    this.ring(p.x - p.tx * 0.7, p.z - p.tz * 0.7, 12, 3);
  }
  ring(x, z, n, v) {
    let i = 0;
    this.many(n, () => {
      const a = (i++ / n) * 6.28 + spread(0.2),
        w = v * (0.8 + Math.random() * 0.4);
      return {
        x,
        y: 0.12,
        z,
        vx: Math.cos(a) * w,
        vz: Math.sin(a) * w,
        vy: 0.5 + Math.random() * 0.6,
        size: 0.45,
        grow: 2,
        life: 0.55,
        color: pick(['#e3edbd', '#eadfb8', '#ffffff']),
        alpha: 0.42,
        drag: 2.6,
      };
    });
  }
  thump(p, speed) {
    this.ring(p.x + p.tx * 0.8, p.z + p.tz * 0.8, 20, 5.2);
    this.many(18, () => {
      const a = Math.random() * 6.28,
        v = 1.4 + Math.random() * 2.6;
      return {
        x: p.x + p.tx * 0.8,
        y: 0.1,
        z: p.z + p.tz * 0.8,
        vx: p.tx * speed * 0.35 + Math.cos(a) * v,
        vz: p.tz * speed * 0.35 + Math.sin(a) * v,
        vy: 2 + Math.random() * 3,
        size: 0.09 + Math.random() * 0.13,
        life: 0.7,
        fall: 11,
        spin: spread(12),
        shape: 'chip',
        color: pick(['#3f8f2e', '#5bb23a', '#7a4f2c', '#8a5c35']),
      };
    });
  }
  land(x, z) {
    this.many(14, () => {
      const a = Math.random() * 6.28,
        v = 1.5 + Math.random() * 2.5;
      return {
        x,
        y: 0.1,
        z,
        vx: Math.cos(a) * v,
        vz: Math.sin(a) * v,
        vy: 0.6 + Math.random(),
        size: 0.4,
        grow: 1.5,
        life: 0.5,
        color: pick(['#cfe09a', '#dccf9f']),
        alpha: 0.3,
        drag: 3,
      };
    });
  }
  sparkle(x, y, z, colors = ['#fff3b8', '#ffd24a', '#ffffff'], n = 12, v = 3.4) {
    this.many(n, () => {
      const a = Math.random() * 6.28,
        b = spread(1);
      return {
        x,
        y,
        z,
        vx: Math.cos(a) * v * Math.random(),
        vz: Math.sin(a) * v * Math.random(),
        vy: b * v + 1,
        size: 0.12 + Math.random() * 0.2,
        life: 0.45 + Math.random() * 0.35,
        spin: spread(5),
        shape: Math.random() < 0.85 ? 'star' : 'puff',
        color: pick(colors),
        fall: 2.5,
        drag: 1.5,
        shrink: true,
      };
    });
  }
  burst(x, y, z, f, v, colors, n, shape = 'chip', size = 0.16) {
    this.many(n, () => ({
      x: x + spread(0.9),
      y: y + spread(0.4),
      z: z + spread(0.9),
      vx: f.tx * v * (0.2 + Math.random() * 0.6) + spread(3),
      vz: f.tz * v * (0.2 + Math.random() * 0.6) + spread(3),
      vy: 1.5 + Math.random() * 4.5,
      size: size * (0.5 + Math.random()),
      flip: Math.random(),
      life: 0.7 + Math.random() * 0.6,
      fall: 9,
      spin: spread(10),
      shape,
      color: pick(colors),
      drag: 0.8,
    }));
  }
  confetti(x, y, z, n = 90) {
    this.many(n, () => ({
      x: x + spread(6),
      y: y + Math.random() * 3,
      z: z + spread(6),
      vx: spread(4),
      vy: 2 + Math.random() * 5,
      vz: spread(4),
      size: 0.13 + Math.random() * 0.13,
      life: 3 + Math.random() * 1.6,
      fall: 3.2,
      drag: 1.4,
      spin: spread(9),
      flip: 1,
      shape: 'chip',
      color: pick(['#d7263d', '#ffffff', '#1f9d55', '#ffd24a', '#2f6fd6']),
    }));
  }

  makeStreaks(scene) {
    const n = 26,
      geo = new THREE.PlaneGeometry(0.035, 3.2).rotateX(-Math.PI / 2),
      mat = new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.frustumCulled = false;
    m.renderOrder = 6;
    scene.add(m);
    return {
      m,
      mat,
      list: Array.from({ length: n }, (_, i) => ({
        a: (i / n) * 6.28 + Math.random(),
        r: 2.6 + Math.random() * 3.4,
        z: Math.random() * 34,
      })),
      M: new THREE.Matrix4(),
      Q: new THREE.Quaternion(),
      P: new THREE.Vector3(),
      S: new THREE.Vector3(1, 1, 1),
      up: new THREE.Vector3(0, 1, 0),
      on: 0,
    };
  }

  // Wind lines stream past the horse, stronger the faster it goes, and vanish at an ordinary gallop.
  wind(dt, p, y, speed, amount) {
    const s = this.streaks;
    s.on += (amount - s.on) * Math.min(1, dt * 6);
    s.mat.opacity = s.on * 0.5;
    s.m.visible = s.on > 0.02;
    if (!s.m.visible) return;
    s.Q.setFromAxisAngle(s.up, p.yaw);
    s.list.forEach((k, i) => {
      k.z -= dt * speed * 2.6;
      if (k.z < -4.5) {
        k.z += 30;
        k.a = Math.random() * 6.28;
        k.r = 2.2 + Math.random() * 3.6;
      }
      const side = Math.cos(k.a) * k.r,
        h = 1.6 + y + Math.sin(k.a) * k.r * 0.62;
      s.P.set(p.x + p.tx * k.z - p.tz * side, Math.max(0.25, h), p.z + p.tz * k.z + p.tx * side);
      s.m.setMatrixAt(i, s.M.compose(s.P, s.Q, s.S));
    });
    s.m.instanceMatrix.needsUpdate = true;
  }

  update(dt) {
    const keep = [];
    let i = 0;
    for (const b of this.bits) {
      b.age += dt;
      if (b.age >= b.life) continue;
      keep.push(b);
      const k = Math.exp(-b.drag * dt);
      b.vx *= k;
      b.vz *= k;
      b.vy = b.vy * k - b.fall * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      if (b.y < 0.03) {
        b.y = 0.03;
        b.vy *= -0.25;
        b.vx *= 0.7;
        b.vz *= 0.7;
      }
      b.turn += b.spin * dt;
      const t = b.age / b.life,
        size = (b.size + b.grow * b.age) * (b.shrink ? 1 - t * t : 1);
      this.at.set([b.x, b.y, b.z], i * 3);
      this.look.set(
        [size, b.turn, SHAPES[b.shape], b.flip ? 0.25 + 0.75 * Math.abs(Math.sin(b.age * 9 + b.turn)) : 1],
        i * 4,
      );
      this.color.set(b.color);
      this.tint.set([this.color.r, this.color.g, this.color.b, b.alpha * Math.min(1, (1 - t) * 2.2)], i * 4);
      i++;
    }
    this.bits = keep;
    const g = this.mesh.geometry;
    g.instanceCount = i;
    this.mesh.visible = i > 0;
    for (const n of ['at', 'look', 'tint']) g.attributes[n].needsUpdate = true;
  }
}
