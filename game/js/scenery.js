// Everything round the track: trees, the stand and its crowd, flags, boards, the stalls and the winning post.
import * as THREE from 'three';
import { HALF, RADIUS, WIDTH, LOOP, LANES, LANE_W, RACE_M, laneX, place } from './track.js';
import {
  painted,
  paintedBothSides,
  film,
  paint,
  merge,
  box,
  ball,
  tube,
  scatter,
  matrix,
  canvasTexture,
  LOOK,
} from './film.js';
import { seeded } from './course.js';

const EDGE = WIDTH / 2,
  STAND_Z = RADIUS + EDGE + 24;
export const wind = { value: 0 };

export function buildScenery(scene, quality, logo) {
  trees(scene, quality);
  plants(scene, quality);
  boards(scene, logo);
  flags(scene);
  lamps(scene);
  tents(scene);
  const stand = grandstand(scene);
  crowd(scene, quality, stand);
  lake(scene);
  return { stalls: stalls(scene), gantry: gantry(scene, logo), screen: screen(scene, logo) };
}

const LEAF = [
  ['#9ed64f', '#3f8f2e'],
  ['#7fc845', '#2f7d33'],
  ['#b9dd58', '#569a2f'],
];
function trees(scene, quality) {
  const rnd = seeded(5),
    D = quality.leafDetail;
  // The ghaf, the national tree of the United Arab Emirates: a leaning trunk under a wide umbrella of leaf clumps.
  const ghaf = merge([
    tube(0.4, 0.26, 2.5, [0.18, 1.2, 0], '#a9744a', '#6d432a', 8, 0, -0.14),
    tube(0.22, 0.13, 1.7, [0.85, 3, 0.1], '#a9744a', '#8a5a38', 6, 0, -0.62),
    tube(0.2, 0.12, 1.6, [-0.2, 3, -0.1], '#a9744a', '#8a5a38', 6, 0, 0.62),
    ...Array.from({ length: 8 }, (_, k) => {
      const a = (k / 8) * 6.283,
        r = 1.5 + rnd() * 1.1,
        L = LEAF[k % 3];
      return ball(
        1.55,
        [0.2 + Math.cos(a) * r, 3.9 + rnd() * 0.5, Math.sin(a) * r],
        L[0],
        L[1],
        [1, 0.58, 1],
        D,
      );
    }),
    ball(1.95, [0.2, 4.55, 0], LEAF[2][0], LEAF[0][1], [1, 0.55, 1], D),
  ]);
  const round = merge([
    tube(0.28, 0.2, 2.6, [0, 1.3, 0], '#a9744a', '#6d432a', 8),
    ball(1.95, [0, 3.7, 0], LEAF[1][0], LEAF[1][1], [1, 0.92, 1], D),
    ball(1.25, [0.95, 4.5, 0.4], LEAF[2][0], LEAF[1][1], [1, 0.92, 1], D),
    ball(1.15, [-0.85, 4.3, -0.5], LEAF[0][0], LEAF[1][1], [1, 0.92, 1], D),
    ball(1.0, [0.1, 5.0, 0.3], LEAF[2][0], LEAF[0][1], [1, 0.9, 1], D),
  ]);
  const palm = palmTree();
  const spots = { ghaf: [], round: [], palm: [] },
    p = {};
  const put = (kind, x, z, s) =>
    spots[kind].push(matrix(x, -0.05, z, rnd() * 6.28, [s, s * (0.9 + rnd() * 0.25), s]));
  for (let i = 0; i < quality.trees; i++) {
    const s = rnd() * LOOP,
      out = rnd() < 0.62;
    place(s, out ? EDGE + 20 + Math.pow(rnd(), 1.3) * 60 : -EDGE - 34 - rnd() * 24, p);
    if (Math.abs(p.x) < 175 && p.z > STAND_Z - 8) continue; // the stand is there
    put(rnd() < 0.55 ? 'ghaf' : 'round', p.x, p.z, 0.95 + rnd() * 0.75);
  }
  for (let s = 0; s < LOOP; s += 21) {
    place(s, EDGE + 9.5, p);
    if (!(Math.abs(p.x) < 150 && p.z > 0)) put('palm', p.x, p.z, 1.0 + rnd() * 0.3);
  }
  for (let x = -165; x <= 165; x += 22) put('palm', x, STAND_Z - 4.5, 1.05 + rnd() * 0.2);
  for (const [k, geo] of Object.entries({ ghaf, round, palm }))
    scatter(scene, geo, k === 'palm' ? paintedBothSides : painted, spots[k], { name: k, sectors: 12 });
}

function palmTree() {
  const parts = [],
    bends = 6;
  for (let i = 0; i < bends; i++) {
    const y = i * 1.15;
    parts.push(
      tube(
        0.27 - i * 0.022,
        0.235 - i * 0.022,
        1.2,
        [Math.sin(i * 0.22) * 0.5, y + 0.55, 0],
        '#c79a69',
        '#8a5f3b',
        8,
        0,
        -0.1,
      ),
    );
  }
  const top = [0.5, 6.95, 0];
  for (let k = 0; k < 11; k++) {
    const a = (k / 11) * Math.PI * 2,
      up = k % 2 ? 0.55 : 0.95,
      seg = 6,
      pos = [],
      idx = [],
      L = 3.3;
    for (let i = 0; i <= seg; i++) {
      const t = i / seg,
        r = L * t,
        y = up * r - 0.36 * r * r * (0.9 + up * 0.2),
        w = 0.52 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.12)) + 0.02;
      pos.push(r, y - w * 0.55, -w, r, y, 0, r, y - w * 0.55, w);
      if (i < seg) {
        const b = i * 3;
        idx.push(b, b + 1, b + 3, b + 1, b + 4, b + 3, b + 1, b + 2, b + 4, b + 2, b + 5, b + 4);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute((pos.length / 3) * 2, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    parts.push(paint(g, '#a6dc52', '#3f8c34').applyMatrix4(matrix(...top, a)));
  }
  for (let k = 0; k < 5; k++)
    parts.push(
      ball(
        0.17,
        [0.5 + Math.cos(k * 1.26) * 0.26, 6.75, Math.sin(k * 1.26) * 0.26],
        '#d98a34',
        '#a25a1c',
        [1, 1.15, 1],
        1,
      ),
    );
  return merge(parts);
}

function plants(scene, quality) {
  const rnd = seeded(14),
    p = {};
  const shrub = merge(
    [
      [0, 0.5, 0, 0.72, 0],
      [0.62, 0.42, 0.2, 0.55, 1],
      [-0.55, 0.4, 0.3, 0.55, 2],
      [0.1, 0.42, -0.55, 0.52, 1],
    ].map(([x, y, z, r, k]) => ball(r, [x, y, z], LEAF[k][0], LEAF[k][1], [1, 0.86, 1], 1)),
  );
  const bloom = c => {
    const list = [ball(1, [0, 0.02, 0], '#5fa83a', '#397a2b', [1.7, 0.28, 0.9], 1)];
    for (let i = 0; i < 26; i++) {
      const a = rnd() * 6.28,
        r = Math.sqrt(rnd());
      list.push(
        tube(
          0.02,
          0.115,
          0.08,
          [Math.cos(a) * r * 1.5, 0.3 + (1 - r) * 0.1 + rnd() * 0.06, Math.sin(a) * r * 0.75],
          c[i % c.length],
          c[i % c.length],
          6,
        ),
      );
    }
    return merge(list);
  };
  const bed = bloom(['#ff4d5e', '#ffffff', '#ffd64a', '#ff8fa0', '#d65bd0']),
    shrubs = [],
    bedSpots = [];
  for (let i = 0; i < quality.shrubs; i++) {
    const s = rnd() * LOOP,
      out = rnd() < 0.7 && !standing(s);
    place(s, out ? EDGE + 4 + rnd() * 18 : -EDGE - 2.5 - rnd() * 10, p);
    if (Math.abs(p.x) < 170 && p.z > STAND_Z - 10) continue;
    shrubs.push(matrix(p.x, -0.05, p.z, rnd() * 6, 0.8 + rnd() * 0.9));
  }
  let k = 0;
  for (let s = 5; s < LOOP; s += 13) {
    k++;
    if (k % 2 && standing(s)) continue;
    place(s, k % 2 ? EDGE + 3 : -EDGE - 3, p);
    bedSpots.push(matrix(p.x, -0.04, p.z, p.yaw + Math.PI / 2, 0.85 + rnd() * 0.4));
  }
  scatter(scene, shrub, painted, shrubs, { name: 'Shrubs', sectors: 12 });
  scatter(scene, bed, painted, bedSpots, { name: 'Flowers', sectors: 12 });
}

// People stand along the rail from the last bend to a little past the winning post.
const standing = d => d > 374 && d < RACE_M + 96;
const RED = '#c8102e',
  GREEN = '#0f8a43',
  INK = '#15161c',
  CREAM = '#fdfbf6';
function boards(scene, logo) {
  const tex = canvasTexture(1024, 192, (g, w, h) => {
    g.fillStyle = INK;
    g.fillRect(0, 0, w, h);
    g.fillStyle = RED;
    g.fillRect(0, h - 22, w, 22);
    g.fillStyle = GREEN;
    g.fillRect(0, 0, w, 22);
    g.drawImage(logo, 40, 34, 124, 124);
    g.fillStyle = CREAM;
    g.font = '700 84px Fraunces, Georgia, serif';
    g.textBaseline = 'middle';
    g.fillText('Al Leith Racing', 200, h / 2 + 4);
  });
  const face = new THREE.PlaneGeometry(5.6, 1.05),
    back = merge([
      box([5.8, 1.2, 0.16], [0, 0, -0.1], '#2b2d38', '#15161c', 0.06),
      tube(0.06, 0.06, 0.7, [-2.2, -0.75, -0.14], '#30323c', '#15161c', 6),
      tube(0.06, 0.06, 0.7, [2.2, -0.75, -0.14], '#30323c', '#15161c', 6),
    ]),
    places = [],
    p = {};
  // Turned a little towards the riders, so the name can be read while galloping past.
  for (let s = 20; s < LOOP; s += 38) {
    const crowd = standing(s);
    place(s, crowd ? -EDGE - 2.2 : EDGE + 2.4, p);
    places.push(matrix(p.x, 1.02, p.z, p.yaw + (crowd ? -1 : 1) * (Math.PI / 2 + 0.62)));
  }
  scatter(
    scene,
    face,
    new THREE.MeshLambertMaterial({ map: tex, emissive: '#333333', emissiveMap: tex }),
    places,
    { name: 'Boards', sectors: 12 },
  );
  scatter(scene, back, painted, places, { name: 'Board backs', sectors: 12 });
}

function flags(scene) {
  const pole = merge([
    tube(0.09, 0.055, 8.4, [0, 4.2, 0], '#ffffff', '#cfd4e2', 8),
    ball(0.15, [0, 8.5, 0], '#ffd873', '#c98a1e', [1, 1, 1], 1),
  ]);
  const cloth = new THREE.PlaneGeometry(2.7, 1.6, 12, 2).translate(1.4, 7.4, 0),
    col = [],
    house = ['#e02a42', '#17995a', '#fff4e2'].map(c => new THREE.Color(c));
  // One plain colour with a cream band by the pole, so no flag looks like a country's.
  const g = cloth.toNonIndexed(),
    gp = g.attributes.position;
  for (let i = 0; i < gp.count; i += 3) {
    const x = (gp.getX(i) + gp.getX(i + 1) + gp.getX(i + 2)) / 3,
      band = x > 0.5 && x < 0.95;
    for (let j = 0; j < 3; j++) col.push(1, band ? 1.4 : 1, band ? 1.4 : 1);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mat = new THREE.MeshLambertMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    emissive: '#3a3330',
  });
  mat.onBeforeCompile = s => {
    s.uniforms.wind = wind;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float wind;')
      .replace(
        '#include <begin_vertex>',
        'vec3 transformed = position; float along = max(position.x - 0.05, 0.0); float ph = instanceMatrix[3].x * 0.35 + instanceMatrix[3].z * 0.2; transformed.z += sin(along * 2.6 - wind * 5.5 + ph) * 0.17 * along; transformed.y += sin(along * 1.7 - wind * 4.0 + ph) * 0.05 * along;',
      );
  };
  const places = [],
    p = {};
  for (let s = 8; s < LOOP; s += 34) {
    place(s, EDGE + 6.2, p);
    places.push(matrix(p.x, 0, p.z, Math.PI * 0.15));
  }
  for (let x = -150; x <= 150; x += 25) places.push(matrix(x, 25.5, STAND_Z + 27, Math.PI * 0.15));
  scatter(scene, pole, painted, places, { name: 'Flag poles', sectors: 12 });
  scatter(
    scene,
    g,
    mat,
    places.map((matrix, i) => ({ matrix, color: house[i % 3] })),
    { name: 'Flags', sectors: 12 },
  );
}

function lamps(scene) {
  const g = merge([
      tube(0.13, 0.1, 0.6, [0, 0.3, 0], '#2f7a58', '#174432', 8),
      tube(0.06, 0.05, 4.2, [0, 2.3, 0], '#2f7a58', '#1c513b', 6),
      ...[-1, 1].flatMap(s => [
        tube(0.04, 0.04, 0.72, [s * 0.3, 4.45, 0], '#2f7a58', '#2f7a58', 5, 0, s * -1.05),
        ball(0.24, [s * 0.62, 4.62, 0], '#fff3c9', '#ffd98a', [1, 1.15, 1], 1),
      ]),
    ]),
    places = [],
    p = {};
  for (let s = 15; s < LOOP; s += 27) {
    place(s, -EDGE - 4.5, p);
    places.push(matrix(p.x, 0, p.z, p.yaw));
  }
  scatter(scene, g, painted, places, { name: 'Lamps', sectors: 12 });
}

function tents(scene) {
  const peak = () => {
    const g = new THREE.ConeGeometry(3.2, 2.7, 4, 5, true).rotateY(Math.PI / 4),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = (p.getY(i) + 1.35) / 2.7,
        k = 1 - Math.sin(t * Math.PI) * 0.22;
      p.setX(i, p.getX(i) * k);
      p.setZ(i, p.getZ(i) * k);
    }
    g.computeVertexNormals();
    return g;
  };
  const one = merge([
      box([4.4, 2.1, 4.4], [0, 1.05, 0], '#ffffff', '#e9dfe0', 0.08),
      paint(peak(), '#ffffff', '#ffe9dc').translate(0, 3.4, 0),
      box([4.6, 0.32, 4.6], [0, 2.12, 0], RED, RED, 0.06),
      tube(0.03, 0.03, 0.9, [0, 5.1, 0], '#ffffff', '#ffffff', 5),
    ]),
    places = [],
    p = {};
  for (let s = 700; s < 900; s += 10) {
    place(s, EDGE + 26, p);
    places.push(matrix(p.x, 0, p.z, p.yaw));
  }
  for (let s = 190; s < 372; s += 11) {
    place(s, EDGE + 24, p);
    places.push(matrix(p.x, 0, p.z, p.yaw));
  }
  scatter(scene, one, painted, places, { name: 'Tents', sectors: 8 });
}

function lake(scene) {
  const g = new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2),
    p = g.attributes.position;
  for (let i = 1; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)),
      k = 1 + Math.sin(a * 3) * 0.12 + Math.sin(a * 5 + 1) * 0.06;
    p.setXYZ(i, p.getX(i) * k * 62, 0, p.getZ(i) * k * 15);
  }
  const mat = new THREE.ShaderMaterial({
    fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]),
    vertexShader:
      '#include <common>\n#include <fog_pars_vertex>\nvarying vec2 at; void main(){ at = position.xz; vec4 mvPosition = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mvPosition; #include <fog_vertex>\n}'.replace(
        ' #include',
        '\n#include',
      ),
    fragmentShader:
      '#include <common>\n#include <fog_pars_fragment>\nuniform float wind; varying vec2 at; void main(){ float a = sin(at.x*0.9+wind*1.3)+sin(at.y*2.1-wind*1.7+at.x*0.3)+sin((at.x+at.y)*1.7+wind); vec3 c = mix(vec3(0.16,0.55,0.72), vec3(0.55,0.83,0.90), smoothstep(-1.0,2.0,a)); c += vec3(1.0,0.9,0.75)*smoothstep(2.35,2.9,a)*0.8; gl_FragColor = vec4(c,1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}',
  });
  mat.uniforms.wind = wind;
  const m = new THREE.Mesh(g, mat);
  m.position.set(0, 0.02, 0);
  m.name = 'Lake';
  scene.add(m);
}

const bend = x => STAND_Z - 0.00055 * x * x; // the stand's front curves gently towards the track at both ends
function grandstand(scene) {
  const rows = 11,
    half = 140,
    seg = 40,
    tiers = [],
    parts = [],
    strip = (y0, z0, y1, z1, high, low, from = -half, to = half) => {
      const pos = [],
        idx = [];
      for (let i = 0; i <= seg; i++) {
        const x = from + ((to - from) * i) / seg,
          b = bend(x);
        pos.push(x, y0, b + z0, x, y1, b + z1);
        if (i < seg) {
          const k = i * 2;
          idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute((pos.length / 3) * 2, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return paint(g, high, low);
    };
  parts.push(strip(0, 0, 2.2, 0, '#fff4e6', '#e2cdbd'), strip(2.2, 0, 2.2, 1.6, '#f3e2d0', '#f3e2d0'));
  for (let r = 0; r < rows; r++) {
    const y = 2.2 + r * 0.92 + (r > 5 ? 3.4 : 0),
      z = 1.6 + r * 1.55 + (r > 5 ? 1.2 : 0);
    parts.push(
      strip(y, z, y + 0.92, z, '#f7e7d8', '#cdb2a4'),
      strip(y + 0.92, z, y + 0.92, z + 1.55, '#e9d5c6', '#e9d5c6'),
    );
    tiers.push({ y: y + 0.92, z: z + 0.7 });
  }
  parts.push(
    strip(2.2 + 6 * 0.92, 11.2, 11.1, 11.2, '#5f86b8', '#a9d0ea'),
    strip(2.2 + 11 * 0.92 + 3.4, 19.8, 23, 19.8, '#f3e2d0', '#d9bcae'),
  );
  // The long crescent roof that sails out over the seats.
  const roof = [],
    ri = [],
    S = 48,
    W = 8;
  for (let i = 0; i <= S; i++)
    for (let j = 0; j <= W; j++) {
      const u = (i / S) * 2 - 1,
        t = j / W,
        x = u * 172,
        reach = 34 * Math.pow(Math.max(0, 1 - Math.abs(u) ** 2.4), 0.6);
      roof.push(
        x,
        21.5 + Math.sin(t * Math.PI * 0.8) * 4.6 - Math.abs(u) ** 2 * 5 + (1 - t) * 1.6,
        bend(x) + 24 - t * reach,
      );
    }
  for (let i = 0; i < S; i++)
    for (let j = 0; j < W; j++) {
      const a = i * (W + 1) + j,
        b = a + W + 1;
      ri.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(roof, 3));
  rg.setAttribute('uv', new THREE.Float32BufferAttribute((roof.length / 3) * 2, 2));
  rg.setIndex(ri);
  rg.computeVertexNormals();
  parts.push(paint(rg, '#ffffff', '#ffdcc4'));
  for (let x = -130; x <= 130; x += 26)
    parts.push(tube(0.34, 0.26, 22, [x, 11, bend(x) + 15], '#ffffff', '#d9c3bb', 8));
  for (const s of [-1, 1])
    for (let k = 0; k < 4; k++)
      parts.push(
        box(
          [16, 15 - k * 2.4, 13],
          [s * (151 + k * 15.5), (15 - k * 2.4) / 2, bend(s * (151 + k * 15.5)) + 12 + k * 1.5],
          '#fff1e2',
          '#dcbfb0',
          0.8,
        ),
        box(
          [14, 1.1, 0.3],
          [s * (151 + k * 15.5), 4, bend(s * (151 + k * 15.5)) + 5.4 + k * 1.5],
          '#8fc3e6',
          '#5d8fbf',
        ),
        box(
          [14, 1.1, 0.3],
          [s * (151 + k * 15.5), 7, bend(s * (151 + k * 15.5)) + 5.4 + k * 1.5],
          '#8fc3e6',
          '#5d8fbf',
        ),
      );
  const m = new THREE.Mesh(
    merge(parts),
    film(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#5a4038' }), {
      edge: 0.1,
    }),
  );
  m.name = 'Grandstand';
  m.matrixAutoUpdate = false;
  scene.add(m);
  return { tiers, half, bend };
}

// Small painted people: round heads, big eyes and simple clothes, eight kinds, each with arms down and arms up.
function peopleAtlas() {
  const W = 128,
    H = 160,
    skins = ['#f2c39b', '#d99a6c', '#a9683f', '#f6d2b3', '#8a5230', '#e3ab7d', '#c98a5a', '#f2c39b'],
    hair = ['#2b1a12', '#1d1512', '#120d0b', '#7a4322', '#120d0b', '#33201a', '#1d1512', '#d8a34a'];
  const kinds = [
    { body: '#ffffff', robe: true, ghutra: '#ffffff' },
    { body: '#24222c', robe: true, scarf: '#24222c' },
    { body: '#2f6fd6' },
    { body: '#ff5470', robe: true, long: true },
    { body: '#ffffff', robe: true, ghutra: '#e23b4e' },
    { body: '#ffc23d' },
    { body: '#26b277' },
    { body: '#9d5be0', robe: true, long: true },
  ];
  return canvasTexture(W * 8, H * 2, g => {
    kinds.forEach((k, i) =>
      [0, 1].forEach(up => {
        g.save();
        g.translate(i * W + W / 2, up * H);
        const round = (x, y, w, h, r) => {
          g.beginPath();
          g.roundRect(x, y, w, h, r);
          g.fill();
        };
        g.strokeStyle = k.body;
        g.lineCap = 'round';
        g.lineWidth = 17;
        g.beginPath();
        if (up) {
          g.moveTo(-26, 92);
          g.lineTo(-42, 44);
          g.moveTo(26, 92);
          g.lineTo(42, 44);
        } else {
          g.moveTo(-26, 92);
          g.lineTo(-36, 128);
          g.moveTo(26, 92);
          g.lineTo(36, 128);
        }
        g.stroke();
        g.fillStyle = skins[i];
        for (const s of [-1, 1]) {
          g.beginPath();
          g.arc(s * (up ? 44 : 37), up ? 34 : 136, 9, 0, 7);
          g.fill();
        }
        const G = g.createLinearGradient(0, 78, 0, H);
        G.addColorStop(0, k.body);
        G.addColorStop(1, 'rgba(60,40,80,1)');
        g.fillStyle = k.body;
        round(-30, 76, 60, 90, 24);
        g.globalAlpha = 0.28;
        g.fillStyle = G;
        round(-30, 76, 60, 90, 24);
        g.globalAlpha = 1;
        if (k.long || k.scarf) {
          g.fillStyle = k.scarf || hair[i];
          g.beginPath();
          g.ellipse(0, 52, 37, 42, 0, 0, 7);
          g.fill();
        }
        g.fillStyle = skins[i];
        g.beginPath();
        g.ellipse(0, 50, 29, 31, 0, 0, 7);
        g.fill();
        if (k.ghutra) {
          g.fillStyle = k.ghutra;
          g.beginPath();
          g.ellipse(0, 38, 35, 27, 0, Math.PI, 0);
          g.lineTo(37, 82);
          g.lineTo(24, 74);
          g.lineTo(25, 40);
          g.lineTo(-25, 40);
          g.lineTo(-24, 74);
          g.lineTo(-37, 82);
          g.fill();
          g.fillStyle = '#1b1b20';
          g.fillRect(-32, 24, 64, 7);
        } else {
          g.fillStyle = k.scarf || hair[i];
          g.beginPath();
          g.ellipse(0, 36, 32, 24, 0, Math.PI, 0);
          g.quadraticCurveTo(10, 30, -4, 34);
          g.quadraticCurveTo(-22, 36, -32, 36);
          g.fill();
        }
        for (const s of [-1, 1]) {
          g.fillStyle = '#fff';
          g.beginPath();
          g.ellipse(s * 11, 52, 7.5, 9, 0, 0, 7);
          g.fill();
          g.fillStyle = '#2a1a14';
          g.beginPath();
          g.arc(s * 10, 53, 5, 0, 7);
          g.fill();
          g.fillStyle = '#fff';
          g.beginPath();
          g.arc(s * 10 + 2, 51, 1.8, 0, 7);
          g.fill();
          g.fillStyle = 'rgba(255,110,100,.35)';
          g.beginPath();
          g.arc(s * 19, 63, 5, 0, 7);
          g.fill();
        }
        g.fillStyle = up ? '#8c2f35' : '#a2443f';
        g.beginPath();
        if (up) g.ellipse(0, 67, 9, 7, 0, 0, 7);
        else {
          g.arc(0, 62, 9, 0.2, Math.PI - 0.2);
        }
        g.fill();
        g.restore();
      }),
    );
  });
}

export const cheer = { value: 0 };
function crowd(scene, quality, stand) {
  const rnd = seeded(77),
    n = [],
    geo = new THREE.InstancedBufferGeometry(),
    quad = new THREE.PlaneGeometry(1.0, 1.25).translate(0, 0.62, 0);
  geo.index = quad.index;
  geo.setAttribute('position', quad.attributes.position);
  geo.setAttribute('uv', quad.attributes.uv);
  const every = quality.crowd;
  for (const t of stand.tiers)
    for (let x = -stand.half + 1; x < stand.half; x += every * (0.75 + rnd() * 0.5))
      if (rnd() < 0.93) n.push([x, t.y, stand.bend(x) + t.z, 0]);
  const p = {};
  for (let row = 0; row < 3; row++)
    for (let d = 350; d < RACE_M + 90; d += every * (0.8 + rnd() * 0.5)) {
      place(d, EDGE + 1.7 + row * 1.0, p);
      if (p.z > 40 || d > 380) n.push([p.x, 0, p.z, p.yaw - Math.PI / 2 + Math.PI]);
    }
  const at = new Float32Array(n.length * 4),
    kind = new Float32Array(n.length * 2);
  n.forEach(([x, y, z, yaw], i) => {
    at.set([x, y, z, yaw || Math.PI], i * 4);
    kind.set([Math.floor(rnd() * 8), rnd()], i * 2);
  });
  geo.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4));
  geo.setAttribute('kind', new THREE.InstancedBufferAttribute(kind, 2));
  geo.instanceCount = n.length;
  const mat = new THREE.ShaderMaterial({
    fog: true,
    side: THREE.DoubleSide,
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      people: { value: peopleAtlas() },
      wind,
      cheer,
    },
    vertexShader: `#include <common>
      #include <fog_pars_vertex>
      attribute vec4 at; attribute vec2 kind; uniform float wind, cheer; varying vec2 vUv; varying float shade;
      void main(){ float beat = wind * (5.0 + kind.y * 3.0) + kind.y * 40.0; float up = step(0.62 - cheer * 0.45, fract(kind.y * 7.3 + wind * 0.22));
        float hop = abs(sin(beat)) * (0.03 + up * (0.10 + 0.16 * cheer)); float s = 0.98 + kind.y * 0.2;
        vec3 side = vec3(cos(at.w), 0.0, -sin(at.w)); vec3 q = at.xyz + side * position.x * s + vec3(0.0, position.y * s + hop, 0.0); q += side * sin(beat * 0.5) * 0.04 * position.y;
        vUv = vec2((kind.x + uv.x) / 8.0, (uv.y + (1.0 - up)) * 0.5); shade = 0.82 + 0.18 * uv.y;
        vec4 mvPosition = viewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `#include <common>
      #include <fog_pars_fragment>
      uniform sampler2D people; varying vec2 vUv; varying float shade;
      void main(){ vec4 c = texture2D(people, vUv); if (c.a < 0.5) discard; gl_FragColor = vec4(c.rgb * shade * vec3(1.02,0.97,0.93), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  m.name = 'Crowd';
  scene.add(m);
}

function stalls(scene) {
  const group = new THREE.Group(),
    p = place(0, 0),
    w = LANES * LANE_W,
    parts = [],
    G = ['#2f9a63', '#155c39'];
  group.position.set(p.x, 0, p.z);
  group.rotation.y = p.yaw;
  group.name = 'Stalls';
  // In this group +Z is the way the horses run and +X is their left.
  for (let k = 0; k <= LANES; k++) {
    const x = w / 2 - k * LANE_W;
    for (const z of [1.7, -1.9]) parts.push(box([0.16, 3.1, 0.16], [x, 1.55, z], ...G, 0.05));
    parts.push(
      box([0.24, 1.5, 3.2], [x, 1.35, -0.1], '#35529c', '#1d2f63', 0.1),
      box([0.14, 0.16, 3.8], [x, 3.1, -0.1], ...G, 0.05),
    );
  }
  for (const z of [1.7, -1.9])
    parts.push(box([w + 0.4, 0.42, 0.22], [0, 3.25, z], '#3bb477', '#1c7a4b', 0.08));
  const own = film(new THREE.MeshLambertMaterial({ vertexColors: true }));
  own.userData.fade = { value: 1 };
  const frame = new THREE.Mesh(merge(parts), own);
  frame.castShadow = true;
  group.add(frame);
  const doors = [],
    leaf = merge([
      box([LANE_W / 2 - 0.14, 1.25, 0.09], [(LANE_W / 2 - 0.14) / 2, 0, 0], '#ffffff', '#e4d9cf', 0.05),
      box([LANE_W / 2 - 0.3, 0.16, 0.12], [(LANE_W / 2 - 0.14) / 2, 0.25, 0], RED, RED, 0.03),
    ]);
  for (let k = 0; k < LANES; k++)
    for (const s of [1, -1]) {
      const m = new THREE.Mesh(leaf, own);
      m.position.set(-laneX(k) + s * (LANE_W / 2 - 0.09), 1.3, 1.82);
      m.scale.x = -s;
      m.userData.side = s;
      group.add(m);
      doors.push(m);
      if (s === 1) {
        const num = new THREE.Mesh(
          new THREE.PlaneGeometry(0.55, 0.42),
          new THREE.MeshBasicMaterial({
            map: canvasTexture(128, 96, (g, W, H) => {
              g.fillStyle = CREAM;
              g.beginPath();
              g.roundRect(0, 0, W, H, 18);
              g.fill();
              g.fillStyle = INK;
              g.font = '700 78px Fraunces, Georgia, serif';
              g.textAlign = 'center';
              g.textBaseline = 'middle';
              g.fillText('23145'[k], W / 2, H / 2 + 6);
            }),
          }),
        );
        num.position.set(-laneX(k), 3.25, -2.03);
        num.rotation.y = Math.PI;
        group.add(num);
      }
    }
  scene.add(group);
  // Once the horses are out the stalls melt away, so the camera never has to push through them.
  return {
    group,
    doors,
    fade(n) {
      own.userData.fade.value = Math.max(0, Math.min(1, n));
      group.visible = n > 0;
    },
    open(t) {
      if (t === 0) this.fade(1);
      for (const d of doors) d.rotation.y = -d.userData.side * Math.min(1, t) * 1.9;
    },
  };
}

function gantry(scene, logo) {
  const p = place(RACE_M, 0),
    group = new THREE.Group();
  group.position.set(p.x, 0, p.z);
  group.rotation.y = p.yaw;
  group.name = 'Winning post';
  const x = EDGE + 0.9,
    parts = [];
  for (const s of [-1, 1])
    parts.push(
      box([0.9, 7.4, 0.9], [s * x, 3.7, 0], '#2d2f3b', '#15161c', 0.2),
      box([1.25, 0.5, 1.25], [s * x, 0.25, 0], RED, '#8d0b20', 0.12),
      ball(0.95, [s * x, 8.1, 0], '#ff4b57', '#b00d26', [1, 1, 0.35], 2),
      ball(0.55, [s * x, 8.1, 0.18], '#ffffff', '#ffe9dc', [1, 1, 0.35], 2),
    );
  parts.push(box([2 * x + 1.6, 1.9, 0.7], [0, 6.6, 0], '#2d2f3b', '#15161c', 0.2));
  const m = new THREE.Mesh(merge(parts), painted);
  m.castShadow = true;
  group.add(m);
  const tex = canvasTexture(
    2048,
    224,
    (g, w, h) => {
      g.fillStyle = RED;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 128; i++)
        for (const y of [0, h - 32]) {
          g.fillStyle = (i + (y ? 1 : 0)) % 2 ? '#fff' : INK;
          g.fillRect(i * 16, y, 16, 16);
          g.fillStyle = (i + (y ? 1 : 0)) % 2 ? INK : '#fff';
          g.fillRect(i * 16, y + 16, 16, 16);
        }
      g.fillStyle = '#fff';
      g.font = '700 120px Fraunces, Georgia, serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('Al Leith Racing', w / 2, h / 2 + 6);
      for (const s of [-1, 1]) {
        g.beginPath();
        g.arc(w / 2 + s * 600, h / 2, 70, 0, 7);
        g.fillStyle = '#fff';
        g.fill();
        g.drawImage(logo, w / 2 + s * 600 - 58, h / 2 - 58, 116, 116);
      }
    },
    { aniso: 8 },
  );
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(2 * x + 0.4, 1.62),
    new THREE.MeshLambertMaterial({ map: tex, emissive: '#555555', emissiveMap: tex }),
  );
  banner.position.set(0, 6.6, -0.37);
  banner.rotation.y = Math.PI;
  group.add(banner);
  const other = banner.clone();
  other.position.z = 0.37;
  other.rotation.y = 0;
  group.add(other);
  scene.add(group);
  return group;
}

function screen(scene, logo) {
  const g = new THREE.Group();
  g.position.set(30, 0, 12);
  g.name = 'Giant screen';
  g.add(
    new THREE.Mesh(
      merge([
        box([35, 12.6, 1.2], [0, 11, 0], '#3a3d4d', '#1a1b23', 0.4),
        ...[-12, 0, 12].map(x => box([0.9, 5, 0.9], [x, 2.4, 0], '#4a4e60', '#20222b', 0.15)),
      ]),
      painted,
    ),
  );
  const tex = canvasTexture(1024, 352, (c, w, h) => {
    const G = c.createLinearGradient(0, 0, w, h);
    G.addColorStop(0, '#12204a');
    G.addColorStop(1, '#7a1530');
    c.fillStyle = G;
    c.fillRect(0, 0, w, h);
    c.beginPath();
    c.fillStyle = '#fff';
    c.arc(190, h / 2, 118, 0, 7);
    c.fill();
    c.drawImage(logo, 190 - 100, h / 2 - 100, 200, 200);
    c.fillStyle = '#fff';
    c.font = '700 104px Fraunces, Georgia, serif';
    c.textBaseline = 'middle';
    c.fillText('Al Leith', 350, h / 2 - 52);
    c.fillText('Racing', 350, h / 2 + 60);
  });
  const f = new THREE.Mesh(new THREE.PlaneGeometry(33.6, 11.4), new THREE.MeshBasicMaterial({ map: tex }));
  f.position.set(0, 11, 0.65);
  g.add(f);
  scene.add(g);
  return g;
}
