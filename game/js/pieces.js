// The things on the turf: boosts, treats and fences, and how each one reacts when a horse reaches it.
import * as THREE from 'three';
import { LANE_W, laneX, place } from './track.js';
import { SHOE_GAP } from './course.js';
import { painted, film, merge, box, ball, tube, paint, matrix, canvasTexture } from './film.js';

const time = { value: 0 };
const FAR = 150,
  NEAR = -14; // metres ahead of and behind the player where pieces are drawn
const GOLD = ['#ffe27a', '#d98a12'];

function glow(color, strength) {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: strength,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

const padMaterial = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: { time },
  polygonOffset: true,
  polygonOffsetFactor: -2,
  vertexShader:
    'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.0); }',
  fragmentShader: `varying vec2 v; uniform float time;
    float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q,0.0)) + min(max(q.x,q.y),0.0) - r; }
    void main(){ vec2 p = (v - 0.5) * vec2(2.3, 3.6); float d = box(p, vec2(1.1,1.75), 0.35);
      float body = smoothstep(0.02,-0.02,d); float rimLine = smoothstep(0.10,0.0,abs(d+0.08));
      float y = p.y - abs(p.x) * -0.75; float s = fract((p.y + abs(p.x) * 0.8) * 0.8 - time * 1.8); float chev = smoothstep(0.0,0.06,s) * smoothstep(0.52,0.44,s) * smoothstep(0.95,0.8,abs(p.x));
      vec3 c = mix(vec3(0.03,0.22,0.55), vec3(0.10,0.55,0.95), v.y); c = mix(c, vec3(0.75,1.0,1.0), chev); c = mix(c, vec3(0.85,1.0,1.0), rimLine);
      gl_FragColor = vec4(c * (1.0 + chev * 0.5), body * 0.96);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});

function horseshoe() {
  const s = new THREE.Shape(),
    n = 20,
    R = 0.42,
    r = 0.24;
  for (let i = 0; i <= n; i++) {
    const a = -0.95 + (i / n) * (Math.PI + 1.9);
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R * 1.08);
  }
  for (let i = n; i >= 0; i--) {
    const a = -0.95 + (i / n) * (Math.PI + 1.9);
    s.lineTo(Math.cos(a) * r, Math.sin(a) * r * 1.08);
  }
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.1,
    bevelEnabled: true,
    bevelSize: 0.035,
    bevelThickness: 0.035,
    bevelSegments: 2,
    curveSegments: 12,
  });
  g.translate(0, 0, -0.05);
  g.rotateZ(Math.PI);
  return paint(g, ...GOLD);
}
function carrot() {
  const parts = [
      paint(
        new THREE.CapsuleGeometry(0.2, 0.75, 4, 10).applyMatrix4(new THREE.Matrix4().makeScale(1, 1, 1)),
        '#ff9a3c',
        '#f06a12',
      ),
    ],
    p = parts[0].attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = (p.getY(i) + 0.58) / 1.16,
      k = 0.22 + Math.pow(Math.max(0, t), 0.7) * 0.95;
    p.setX(i, p.getX(i) * k);
    p.setZ(i, p.getZ(i) * k);
  }
  parts[0].computeVertexNormals();
  for (let k = 0; k < 6; k++) {
    const a = k * 1.05;
    parts.push(
      ball(
        0.11,
        [Math.cos(a) * 0.12, 0.78 + (k % 2) * 0.12, Math.sin(a) * 0.12],
        '#8fe05a',
        '#2f8f36',
        [0.75, 2.3, 0.75],
        1,
      ),
    );
  }
  return merge(parts);
}
const straw = ['#ffd97a', '#d79a38'];
const bale = merge([
  box([0.98, 0.62, 0.72], [0, 0, 0], ...straw, 0.14),
  box([0.09, 0.65, 0.75], [-0.26, 0, 0], '#d7263d', '#a9182c', 0.05),
  box([0.09, 0.65, 0.75], [0.26, 0, 0], '#d7263d', '#a9182c', 0.05),
]);
const barrel = merge([
  tube(0.36, 0.36, 0.98, [0, 0, 0], '#ff4b57', '#c51a30', 14),
  tube(0.375, 0.375, 0.2, [0, 0.24, 0], '#ffffff', '#ffe9e2', 14),
  tube(0.375, 0.375, 0.2, [0, -0.24, 0], '#ffffff', '#f2d8d3', 14),
  tube(0.39, 0.39, 0.06, [0, 0.49, 0], '#ff6b75', '#e0344a', 14),
]);
const hurdleBase = merge([
  box([LANE_W - 0.04, 0.62, 0.5], [0, 0.31, 0], '#4caf3e', '#236b2c', 0.16),
  ...Array.from({ length: 15 }, (_, k) =>
    ball(
      0.23,
      [-1.15 + k * 0.164, 0.66 + (k % 3) * 0.035, (k % 2 ? 1 : -1) * 0.1],
      k % 2 ? '#86d24b' : '#6cc043',
      '#2f8433',
      [1, 0.8, 1.1],
      1,
    ),
  ),
  ...[-1, 1].map(s =>
    box([0.16, 1.05, 0.22], [s * (LANE_W / 2 - 0.08), 0.52, 0], '#ffffff', '#e4d8d0', 0.05),
  ),
  ...Array.from({ length: 7 }, (_, k) =>
    ball(
      0.075,
      [-1.0 + k * 0.33, 0.78 + (k % 2) * 0.06, -0.2],
      k % 2 ? '#ffffff' : '#ff5468',
      k % 2 ? '#ffffff' : '#ff5468',
      [1, 1, 1],
      0,
    ),
  ),
]);
const hurdleRail = merge([
  tube(0.075, 0.075, LANE_W - 0.12, [0, 0, 0], '#ffffff', '#ffffff', 10, 0, Math.PI / 2),
  ...[-0.8, 0, 0.8].map(x => tube(0.08, 0.08, 0.34, [x, 0, 0], '#d7263d', '#d7263d', 10, 0, Math.PI / 2)),
]);
const SHOE = horseshoe(),
  CARROT = carrot();
// A piece is drawn as one shape until somebody hits it; only then does it fall apart into its own bits.
const stack = (geo, spots, still = []) => ({
  parts: spots.map(([x, y, z, ry]) => ({ geo, x, y, z, ry })),
  whole: merge([...still, ...spots.map(([x, y, z, ry]) => geo.clone().applyMatrix4(matrix(x, y, z, ry)))]),
});
const HAY = stack(
  bale,
  [
    [-0.72, 0.31, 0, 0],
    [0.3, 0.31, 0, 0.04],
    [-0.24, 0.93, 0, 0.05],
    [0.78, 0.93, 0, -0.05],
  ].map(([x, y, z, r]) => [x - 0.03, y, z, r]),
);
const BARRELS = stack(barrel, [
  [-0.72, 0.49, 0, 0],
  [0.72, 0.49, 0.06, 1],
  [0, 0.49, -0.12, 2],
  [-0.36, 1.47, -0.04, 1],
  [0.37, 1.47, -0.03, 2],
]);
const HURDLE = stack(hurdleRail, [[0, 1.0, 0, 0]], [hurdleBase]);
const arch = r => {
  const c = new THREE.CurvePath(),
    pts = [];
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI * (1 - i / 24);
    pts.push(new THREE.Vector3(Math.cos(a) * 1.16, 1.65 + Math.sin(a) * 1.16, 0));
  }
  pts.unshift(new THREE.Vector3(-1.16, 0, 0), new THREE.Vector3(-1.16, 0.8, 0));
  pts.push(new THREE.Vector3(1.16, 0.8, 0), new THREE.Vector3(1.16, 0, 0));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), 36, r, 8);
};
const ARCH = arch(0.1),
  HALO = arch(0.26);
const gold = film(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#7a4a00' }), { edge: 1.4 });

function mudShape() {
  const g = new THREE.CircleGeometry(1, 30).rotateX(-Math.PI / 2),
    p = g.attributes.position;
  for (let i = 1; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)),
      k = 1 + 0.12 * Math.sin(a * 4) + 0.08 * Math.sin(a * 7 + 1);
    p.setXYZ(i, p.getX(i) * k * 1.12, 0, p.getZ(i) * k * 1.55);
  }
  return g;
}
const MUD = mudShape(),
  mudMaterial = new THREE.MeshPhongMaterial({
    color: '#6b3f22',
    specular: '#ffd9b0',
    shininess: 60,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
const mudEdge = new THREE.MeshLambertMaterial({
  color: '#94653c',
  polygonOffset: true,
  polygonOffsetFactor: -1,
});

const round = (stops, size = 64) =>
  canvasTexture(size, size, (g, w) => {
    const G = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    for (const [at, c] of stops) G.addColorStop(at, c);
    g.fillStyle = G;
    g.fillRect(0, 0, w, w);
  });
const flat = (w, l) => new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2);

export class Pieces {
  constructor(scene) {
    this.scene = scene;
    this.items = [];
    this.loose = [];
    this.m = new THREE.Matrix4();
    this.n = new THREE.Matrix4();
    this.e = new THREE.Euler(0, 0, 0, 'YXZ');
    this.q = new THREE.Quaternion();
    this.p = new THREE.Vector3();
    this.s = new THREE.Vector3();
    const dark = new THREE.MeshBasicMaterial({
      map: round([
        [0, 'rgba(20,24,60,1)'],
        [0.55, 'rgba(20,24,60,.6)'],
        [1, 'rgba(20,24,60,0)'],
      ]),
      transparent: true,
      depthWrite: false,
      opacity: 0.3,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });
    const soft = round([
        [0, 'rgba(255,255,255,1)'],
        [0.5, 'rgba(255,255,255,.35)'],
        [1, 'rgba(255,255,255,0)'],
      ]),
      halo = (color, opacity) =>
        new THREE.MeshBasicMaterial({
          map: soft,
          color,
          opacity,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        });
    // Every kind of piece is drawn in one go, however many of them are in view.
    const pool = (name, geo, mat, max, { cast = false, order = 0 } = {}) => {
      const m = new THREE.InstancedMesh(geo, mat, max);
      m.name = name;
      m.frustumCulled = false;
      m.castShadow = cast;
      m.renderOrder = order;
      m.count = 0;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(m);
      return m;
    };
    this.pools = {
      shadow: pool('Piece shadows', flat(1, 1), dark, 60),
      mudEdge: pool('Mud edge', MUD, mudEdge, 14),
      mud: pool('Mud', MUD, mudMaterial, 14, { order: 1 }),
      padGlow: pool('Boost glow', flat(3.4, 4.8), halo('#5fd4ff', 0.5), 14, { order: 1 }),
      pad: pool('Boost', flat(2.3, 3.6).rotateY(Math.PI), padMaterial, 14, { order: 2 }),
      hay: pool('Hay', HAY.whole, painted, 14, { cast: true }),
      barrels: pool('Barrels', BARRELS.whole, painted, 14, { cast: true }),
      hurdle: pool('Hurdles', HURDLE.whole, painted, 14, { cast: true }),
      hedge: pool('Hedges', hurdleBase, painted, 14, { cast: true }),
      ring: pool('Rings', ARCH, new THREE.MeshBasicMaterial({ color: '#f6ffff' }), 14),
      ringGlow: pool('Ring glow', HALO, glow('#7ad8ff', 0.42), 14, { order: 3 }),
      shoes: pool('Horseshoes', SHOE, gold, 56, { cast: true }),
      carrot: pool('Carrots', CARROT, painted, 14, { cast: true }),
      carrotGlow: pool('Carrot glow', new THREE.PlaneGeometry(2.4, 2.4), halo('#ffb35c', 0.5), 14, {
        order: 3,
      }),
    };
  }

  load(race) {
    for (const b of this.loose) this.scene.remove(b.mesh);
    this.loose = [];
    this.items = [];
    for (const row of race.rows)
      for (const piece of row.pieces) {
        const p = place(piece.d, laneX(piece.lane));
        this.items.push({
          piece,
          d: piece.d,
          x: p.x,
          z: p.z,
          tx: p.tx,
          tz: p.tz,
          yaw: p.yaw,
          base: new THREE.Matrix4().makeRotationY(p.yaw).setPosition(p.x, 0, p.z),
          gone: [0, 0, 0, 0],
          hit: false,
        });
      }
  }

  // Adds one copy: `x y z` are metres from the middle of the piece, `grow` its size as it rises out of the turf.
  put(name, it, grow, x = 0, y = 0, z = 0, ry = 0, size = 1, sz = size, rz = 0) {
    const pool = this.pools[name];
    if (pool.count >= pool.instanceMatrix.count) return;
    this.m.compose(
      this.p.set(x * grow, y * grow, z * grow),
      this.q.setFromEuler(this.e.set(0, ry, rz)),
      this.s.set(size * grow, (name === 'shadow' ? 1 : Math.min(size, sz)) * grow, sz * grow),
    );
    pool.setMatrixAt(pool.count++, this.n.multiplyMatrices(it.base, this.m));
  }

  // Knocked pieces fly off with the horse's speed, bounce and settle.
  hit(piece, runner) {
    const it = this.items.find(i => i.piece === piece),
      kind = { hay: HAY, barrels: BARRELS, hurdle: HURDLE }[piece.kind];
    if (!it || it.hit || !kind) return;
    it.hit = true;
    const side = laneX(piece.lane) - runner.x || Math.random() - 0.5;
    for (const b of kind.parts) {
      const m = new THREE.Mesh(b.geo, painted);
      m.castShadow = true;
      m.position.set(b.x, b.y, b.z).applyMatrix4(it.base);
      m.rotation.y = it.yaw + b.ry;
      this.scene.add(m);
      const out = (Math.random() - 0.5) * 5 + side * 2.2,
        fwd = 4 + Math.random() * 6,
        up = 2.6 + Math.random() * 3.4;
      this.loose.push({
        mesh: m,
        v: new THREE.Vector3(it.tx * fwd - it.tz * out, up, it.tz * fwd + it.tx * out),
        spin: new THREE.Vector3(
          (Math.random() - 0.2) * 9,
          (Math.random() - 0.5) * 6,
          (Math.random() - 0.5) * 9,
        ),
        r: piece.kind === 'hurdle' ? 0.08 : 0.33,
        life: 5,
      });
    }
  }

  update(dt, focus) {
    time.value += dt;
    const t = time.value;
    for (const k in this.pools) this.pools[k].count = 0;
    this.pools.ringGlow.material.opacity = 0.4 + Math.sin(t * 5) * 0.14;
    this.pools.padGlow.material.opacity = 0.48 + Math.sin(t * 5) * 0.12;
    for (const it of this.items) {
      const ahead = it.d - focus,
        p = it.piece;
      if (ahead > FAR || ahead < NEAR) continue;
      // Pieces rise out of the turf as they come into range, so nothing ever pops into view.
      const u = Math.min(1, (FAR - ahead) / 18),
        g = 0.001 + u * u * (3 - 2 * u),
        bob = i => 1.02 + Math.sin(t * 3 + i * 0.8 + it.d) * 0.1;
      switch (p.kind) {
        case 'boost':
          this.put('padGlow', it, g, 0, 0.03);
          this.put('pad', it, g, 0, 0.035);
          break;
        case 'ring':
          this.put('shadow', it, g, 0, 0.025, 0, 0, 2.7, 0.9);
          this.put('ring', it, g);
          this.put('ringGlow', it, g);
          break;
        case 'mud':
          this.put('mudEdge', it, g, 0, 0.018, 0, 0, 1.12);
          this.put('mud', it, g, 0, 0.026);
          break;
        case 'hay':
        case 'barrels':
          if (!it.hit) {
            this.put('shadow', it, g, 0, 0.025, 0, 0, 2.9, 1.9);
            this.put(p.kind, it, g);
          }
          break;
        case 'hurdle':
          this.put('shadow', it, g, 0, 0.025, 0, 0, LANE_W, 1.4);
          this.put(it.hit ? 'hedge' : 'hurdle', it, g);
          break;
        case 'shoes':
        case 'carrot':
          for (let i = 0; i < (p.kind === 'shoes' ? 4 : 1); i++) {
            if (p.kind === 'shoes' ? p.got[i] : p.used) it.gone[i] += dt * 5;
            const o = it.gone[i];
            if (o >= 1) continue;
            const size = (1 + o * 1.4) * (1 - o);
            if (p.kind === 'shoes')
              this.put('shoes', it, g, 0, bob(i) + o, i * SHOE_GAP, t * 2.6 + i * 0.5, size);
            else {
              this.put('shadow', it, g, 0, 0.025, 0, 0, 1);
              if (!o) this.put('carrotGlow', it, g, 0, 1.05, 0.1, Math.PI);
              this.put('carrot', it, g, 0, bob(0) + o, 0, t * 2.6, size * 1.15, size * 1.15, 0.5);
            }
          }
          break;
      }
    }
    for (const k in this.pools) {
      const m = this.pools[k];
      m.visible = m.count > 0;
      m.instanceMatrix.needsUpdate = true;
    }
    this.fall(dt);
  }

  fall(dt) {
    for (const b of this.loose) {
      b.life -= dt;
      if (b.life <= 0) {
        this.scene.remove(b.mesh);
        continue;
      }
      b.v.y -= 14 * dt;
      b.mesh.position.addScaledVector(b.v, dt);
      b.mesh.rotateX(b.spin.x * dt);
      b.mesh.rotateY(b.spin.y * dt);
      b.mesh.rotateZ(b.spin.z * dt);
      if (b.mesh.position.y < b.r) {
        b.mesh.position.y = b.r;
        b.v.y = Math.abs(b.v.y) * 0.38;
        b.v.x *= 0.7;
        b.v.z *= 0.7;
        b.spin.multiplyScalar(0.6);
        if (b.v.y < 0.5) {
          b.v.set(b.v.x * 0.8, 0, b.v.z * 0.8);
          b.spin.multiplyScalar(0.7);
        }
      }
      if (b.life < 0.5) b.mesh.scale.setScalar(b.life * 2);
    }
    this.loose = this.loose.filter(b => b.life > 0);
  }
}
