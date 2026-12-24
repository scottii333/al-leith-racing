// The turf, the dirt track, the verges and the rails: everything the race runs on.
import * as THREE from 'three';
import { HALF, RADIUS, WIDTH, LOOP, LANES, LANE_W, RACE_M, place } from './track.js';
import { film, painted, paint, merge, tube, box, scatter, matrix, canvasTexture } from './film.js';
import { seeded } from './course.js';

const color = new THREE.Color();

// A flat band that follows the course, `from` and `to` metres either side of the turf's middle line, tinted block by block.
function band(from, to, y, tint, { along = 4, across = 1, tile = 5 } = {}) {
  const n = Math.round(LOOP / along),
    pos = [],
    col = [],
    uv = [],
    idx = [],
    p = {};
  let v = 0;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < across; j++) {
      const s0 = (i / n) * LOOP,
        s1 = ((i + 1) / n) * LOOP,
        x0 = from + ((to - from) * j) / across,
        x1 = from + ((to - from) * (j + 1)) / across;
      color.set(tint(i, j));
      for (const [s, x] of [
        [s0, x0],
        [s0, x1],
        [s1, x1],
        [s1, x0],
      ]) {
        place(s, x, p);
        pos.push(p.x, y, p.z);
        col.push(color.r, color.g, color.b);
        uv.push(x / tile, s / tile);
      }
      idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
      v += 4;
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  );
  g.setIndex(idx);
  return g;
}

// Hand-painted grass: thousands of soft strokes, light on dark, that tile without a seam.
function grassTexture() {
  return canvasTexture(
    512,
    512,
    (g, w, h) => {
      const rnd = seeded(5);
      g.fillStyle = '#c9cfc0';
      g.fillRect(0, 0, w, h);
      const blob = (x, y, r, a, light) => {
        for (const ox of [-w, 0, w])
          for (const oy of [-h, 0, h]) {
            const G = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
            G.addColorStop(0, light ? `rgba(255,255,235,${a})` : `rgba(120,140,110,${a})`);
            G.addColorStop(1, 'rgba(0,0,0,0)');
            g.fillStyle = G;
            g.fillRect(x + ox - r, y + oy - r, 2 * r, 2 * r);
          }
      };
      for (let i = 0; i < 40; i++) blob(rnd() * w, rnd() * h, 40 + rnd() * 70, 0.16, rnd() < 0.5);
      g.lineCap = 'round';
      for (let i = 0; i < 5200; i++) {
        const x = rnd() * w,
          y = rnd() * h,
          a = -Math.PI / 2 + (rnd() - 0.5) * 1.1,
          L = 7 + rnd() * 13,
          t = i / 5200,
          shade = 120 + t * 125 + rnd() * 16;
        g.strokeStyle = `rgba(${shade | 0},${Math.min(255, shade + 8) | 0},${(shade * 0.86) | 0},.75)`;
        g.lineWidth = 1.2 + rnd() * 1.6;
        for (const ox of [-w, 0, w])
          for (const oy of [-h, 0, h]) {
            const X = x + ox,
              Y = y + oy;
            if (X < -20 || X > w + 20 || Y < -20 || Y > h + 20) continue;
            g.beginPath();
            g.moveTo(X, Y);
            g.quadraticCurveTo(
              X + Math.cos(a) * L * 0.5 + 2,
              Y + Math.sin(a) * L * 0.5,
              X + Math.cos(a) * L,
              Y + Math.sin(a) * L,
            );
            g.stroke();
          }
      }
    },
    { repeat: true, aniso: 8 },
  );
}
function sandTexture() {
  return canvasTexture(
    256,
    256,
    (g, w, h) => {
      const rnd = seeded(8);
      g.fillStyle = '#dcd8d2';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) {
        const s = 170 + rnd() * 85;
        g.fillStyle = `rgba(${s},${s},${s},.5)`;
        g.beginPath();
        g.ellipse(rnd() * w, rnd() * h, 1 + rnd() * 2.4, 1 + rnd() * 1.4, 0, 0, 7);
        g.fill();
      }
    },
    { repeat: true },
  );
}

const EDGE = WIDTH / 2;

export function buildGround(scene, quality) {
  const grass = grassTexture();
  const turf = film(new THREE.MeshLambertMaterial({ vertexColors: true, map: grass }), { edge: 0 });
  const add = (geo, mat, name) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    scene.add(m);
    return m;
  };

  const mown = ['#5fc23a', '#4aab30'],
    verge = ['#79bd45', '#70b43f', '#80c24a'];
  // The mower leaves a chequered pattern, and its blocks rushing past are what makes the gallop feel fast.
  add(
    band(-EDGE, EDGE, 0, (i, j) => mown[(Math.floor(i / 2) + j) % 2], { along: 4, across: 6 }),
    turf,
    'Turf',
  );
  add(
    band(-EDGE - 14, -EDGE, -0.02, (i, j) => verge[(i * 7 + j) % 3], { along: 9, across: 2, tile: 6 }),
    turf,
    'Inner verge',
  );
  add(
    band(EDGE, EDGE + 26, -0.02, (i, j) => verge[(i * 5 + j * 2) % 3], { along: 9, across: 3, tile: 6 }),
    turf,
    'Outer verge',
  );
  add(
    band(-EDGE - 30, -EDGE - 14, -0.03, (i, j) => (j % 2 ? '#c98a58' : '#c08150'), {
      along: 6,
      across: 2,
      tile: 7,
    }),
    film(new THREE.MeshLambertMaterial({ vertexColors: true, map: sandTexture() }), { edge: 0 }),
    'Dirt track',
  );

  const infield = new THREE.Shape();
  const p = {};
  for (let i = 0; i <= 120; i++) {
    place((i / 120) * LOOP, -EDGE - 30, p);
    infield[i ? 'lineTo' : 'moveTo'](p.x, -p.z);
  }
  const inner = new THREE.ShapeGeometry(infield).rotateX(-Math.PI / 2);
  const q = inner.attributes.position,
    u = inner.attributes.uv;
  for (let i = 0; i < q.count; i++) u.setXY(i, q.getX(i) / 7, q.getZ(i) / 7);
  const im = turf.clone();
  film(im, { edge: 0 });
  im.vertexColors = false;
  im.color.set('#6fb63f');
  add(inner, im, 'Infield').position.y = -0.04;
  const out = new THREE.CircleGeometry(900, 40).rotateX(-Math.PI / 2),
    ou = out.attributes.uv,
    op = out.attributes.position;
  for (let i = 0; i < ou.count; i++) ou.setXY(i, op.getX(i) / 9, op.getZ(i) / 9);
  const om = im.clone();
  film(om, { edge: 0 });
  om.color.set('#86bb52');
  const far = add(out, om, 'Outfield');
  far.position.y = -0.12;
  scene.traverse(o => {
    if (!o.matrixAutoUpdate) o.updateMatrix();
  });

  rails(scene);
  tufts(scene, quality);
  lanes(scene);
}

function rails(scene) {
  const white = '#ffffff';
  const post = tube(0.055, 0.045, 1.2, [0, 0.6, 0], white, '#c9cfdd', 8);
  const posts = [],
    p = {};
  for (const x of [-EDGE - 0.35, EDGE + 0.35])
    for (let s = 0; s < LOOP; s += 4.2) {
      place(s, x, p);
      posts.push(matrix(p.x, 0, p.z, p.yaw + (x > 0 ? Math.PI : 0)));
    }
  scatter(scene, post, painted, posts, { name: 'Rail posts', sectors: 12 });

  // The top rail is one smooth tube round the whole course, cut in eight so hidden parts cost nothing.
  for (const x of [-EDGE - 0.35, EDGE + 0.35])
    for (let k = 0; k < 8; k++) {
      const pos = [],
        nor = [],
        idx = [],
        steps = 34,
        sides = 7;
      for (let i = 0; i <= steps; i++) {
        place(((k + i / steps) / 8) * LOOP, x, p);
        for (let j = 0; j < sides; j++) {
          const a = (j / sides) * Math.PI * 2,
            c = Math.cos(a),
            s = Math.sin(a);
          pos.push(p.x - p.tz * c * 0.075, 1.22 + s * 0.075, p.z + p.tx * c * 0.075);
          nor.push(-p.tz * c, s, p.tx * c);
        }
        if (i < steps)
          for (let j = 0; j < sides; j++) {
            const a = i * sides + j,
              b = i * sides + ((j + 1) % sides);
            idx.push(a, b, a + sides, b, b + sides, a + sides);
          }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setIndex(idx);
      const m = new THREE.Mesh(g, railMaterial);
      m.name = 'Rail';
      m.matrixAutoUpdate = false;
      scene.add(m);
    }
}
const railMaterial = film(
  new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#4a4f66', side: THREE.DoubleSide }),
  { edge: 0.2 },
);

function tufts(scene, quality) {
  const blade = (x, z, h, lean, ry) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.05, 0, 0, 0.05, 0, 0, lean, h, 0], 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(6, 2));
    return paint(g.applyMatrix4(matrix(x, 0, z, ry)), '#b6e36a', '#4d9b32');
  };
  const rnd = seeded(21),
    geo = merge(
      [0, 1, 2, 3, 4, 5, 6].map(i =>
        blade((rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.3, 0.22 + rnd() * 0.24, (rnd() - 0.5) * 0.22, i * 0.9),
      ),
    );
  const places = [],
    p = {},
    n = quality.tufts;
  for (let i = 0; i < n; i++) {
    const s = rnd() * LOOP,
      inner = rnd() < 0.45 || (s > 374 && s < RACE_M + 96),
      near = Math.pow(rnd(), 1.8);
    place(s, inner ? -EDGE - 0.3 - near * 12 : EDGE + 0.3 + near * 16, p);
    places.push(matrix(p.x, -0.02, p.z, rnd() * 6, 0.8 + rnd() * 1.1));
  }
  const m = film(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { edge: 0 });
  scatter(scene, geo, m, places, { name: 'Grass tufts', sectors: 14 });
}

// Faint chalk marks between the lanes, only as far as the winning post: enough to steer by, too light to look like a road.
function lanes(scene) {
  const g = new THREE.PlaneGeometry(0.09, 1.3).rotateX(-Math.PI / 2),
    places = [],
    p = {};
  for (let k = 1; k < LANES; k++)
    for (let d = 14; d < RACE_M - 4; d += 6) {
      place(d, (k - LANES / 2) * LANE_W, p);
      places.push(matrix(p.x, 0.012, p.z, p.yaw));
    }
  scatter(
    scene,
    g,
    new THREE.MeshBasicMaterial({ color: '#f4ffe2', transparent: true, opacity: 0.2, depthWrite: false }),
    places,
    { name: 'Lane marks', sectors: 12 },
  );
  const line = new THREE.PlaneGeometry(WIDTH, 0.9).rotateX(-Math.PI / 2),
    tex = canvasTexture(512, 32, (c, w, h) => {
      for (let i = 0; i < 32; i++)
        for (let j = 0; j < 2; j++) {
          c.fillStyle = (i + j) % 2 ? '#16181f' : '#ffffff';
          c.fillRect((i * w) / 32, (j * h) / 2, w / 32, h / 2);
        }
    });
  place(RACE_M, 0, p);
  const m = new THREE.Mesh(line, new THREE.MeshLambertMaterial({ map: tex }));
  m.position.set(p.x, 0.02, p.z);
  m.rotation.y = p.yaw;
  m.receiveShadow = true;
  m.name = 'Finish line';
  scene.add(m);
}
