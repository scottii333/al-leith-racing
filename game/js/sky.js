// A bright late-afternoon sky with painted clouds, a far skyline and balloons drifting over the course.
import * as THREE from 'three';
import {
  LOOK,
  painted,
  ball,
  tube,
  box,
  merge,
  paint,
  scatter,
  matrix,
  canvasTexture,
  film,
} from './film.js';
import { seeded } from './course.js';

export function buildSky(scene, quality) {
  scene.fog = new THREE.Fog(LOOK.fog, 130, 760);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(880, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { sun: { value: LOOK.sunFrom } },
      vertexShader:
        'varying vec3 dir; void main(){ dir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      // These are the exact colours seen on screen, so the haze over the course and the foot of the sky always match.
      fragmentShader: `varying vec3 dir; uniform vec3 sun; vec3 rgb(float r, float g, float b){ return vec3(r,g,b) / 255.0; }
      void main(){ vec3 d = normalize(dir); float h = max(d.y, 0.0);
        vec3 c = mix(rgb(255.,224.,198.), rgb(255.,205.,178.), smoothstep(0.0,0.05,h));
        c = mix(c, rgb(178.,212.,252.), smoothstep(0.03,0.17,h));
        c = mix(c, rgb(84.,160.,244.), smoothstep(0.13,0.46,h));
        c = mix(c, rgb(38.,104.,214.), smoothstep(0.42,1.0,h));
        float s = max(dot(d, sun), 0.0);
        c = mix(c, rgb(255.,236.,196.), clamp(pow(s, 7.0) * 0.35 + pow(s, 80.0) * 0.5 + smoothstep(0.9985,0.9992,s), 0.0, 1.0));
        gl_FragColor = vec4(c, 1.0);
      }`,
    }),
  );
  dome.name = 'Sky';
  dome.renderOrder = -10;
  scene.add(dome);

  clouds(scene);
  skyline(scene);
  return { dome, balloons: balloons(scene) };
}

function clouds(scene) {
  const tex = canvasTexture(512, 256, (g, w, h) => {
    const rnd = seeded(12),
      puff = (x, y, r, tone) => {
        const G = g.createRadialGradient(x - r * 0.25, y - r * 0.35, r * 0.1, x, y, r);
        G.addColorStop(0, tone);
        G.addColorStop(0.72, tone);
        G.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = G;
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fill();
      };
    for (let i = 0; i < 26; i++) {
      const t = i / 25;
      puff(
        60 + t * (w - 120),
        h * 0.66 - Math.sin(t * Math.PI) * 26 + rnd() * 16,
        26 + Math.sin(t * Math.PI) * 30,
        'rgba(236,190,200,1)',
      );
    }
    for (let i = 0; i < 26; i++) {
      const t = rnd();
      puff(
        70 + t * (w - 140),
        h * 0.6 - Math.sin(t * Math.PI) * (34 + rnd() * 44),
        16 + Math.sin(t * Math.PI) * 34,
        'rgba(255,236,226,1)',
      );
    }
    for (let i = 0; i < 18; i++) {
      const t = rnd();
      puff(
        100 + t * (w - 200),
        h * 0.52 - Math.sin(t * Math.PI) * (46 + rnd() * 34),
        12 + Math.sin(t * Math.PI) * 24,
        'rgba(255,253,246,1)',
      );
    }
    g.globalCompositeOperation = 'destination-out';
    const G = g.createLinearGradient(0, h * 0.62, 0, h * 0.92);
    G.addColorStop(0, 'rgba(0,0,0,0)');
    G.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = G;
    g.fillRect(0, 0, w, h);
  });
  const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      fog: false,
      opacity: 0.94,
    }),
    rnd = seeded(3),
    places = [];
  for (let i = 0; i < 17; i++) {
    const a = (i / 17) * Math.PI * 2 + rnd() * 0.3,
      h = 70 + rnd() * 190,
      r = 760,
      w = 150 + rnd() * 190;
    places.push(
      matrix(Math.cos(a) * r, h, Math.sin(a) * r, -a - Math.PI / 2, [rnd() < 0.5 ? w : -w, w * 0.46, 1]),
    );
  }
  mat.side = THREE.DoubleSide;
  scatter(scene, new THREE.PlaneGeometry(1, 1), mat, places, { name: 'Clouds', sectors: 6 }).forEach(
    m => (m.renderOrder = -9),
  );
}

function skyline(scene) {
  const rnd = seeded(33),
    parts = [];
  for (let i = 0; i < 70; i++) {
    const a = -Math.PI * 0.98 + rnd() * Math.PI * 0.96,
      r = 430 + rnd() * 90,
      mid = Math.exp(-Math.pow((a + Math.PI / 2) / 0.55, 2)),
      h = 14 + rnd() * 26 + mid * (30 + rnd() * 70),
      w = 9 + rnd() * 12;
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r,
      top = ['#e7a9b4', '#c79fd0', '#f0b59c'][Math.floor(rnd() * 3)];
    parts.push(box([w, h, w], [x, h / 2, z], top, '#ffd3ba', 0, rnd()));
    if (rnd() < 0.45) parts.push(box([w * 0.62, h * 0.24, w * 0.62], [x, h * 1.1, z], top, top, 0, rnd()));
    if (rnd() < 0.2) parts.push(tube(0.8, 0.1, h * 0.3, [x, h * 1.3, z], top, top, 5));
  }
  const m = new THREE.Mesh(merge(parts), new THREE.MeshBasicMaterial({ vertexColors: true }));
  m.name = 'Skyline';
  m.matrixAutoUpdate = false;
  scene.add(m);
}

function balloons(scene) {
  const make = (a, b) => {
    const g = new THREE.SphereGeometry(5, 20, 14),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      if (y < 0) {
        const s = 1 - Math.pow(-y / 5, 1.6) * 0.78;
        p.setX(i, p.getX(i) * s);
        p.setZ(i, p.getZ(i) * s);
        p.setY(i, y * 1.28);
      }
    }
    g.computeVertexNormals();
    const geo = paint(g, a, a),
      q = geo.attributes.position,
      c = geo.attributes.color,
      A = new THREE.Color(a),
      B = new THREE.Color(b);
    for (let i = 0; i < q.count; i += 3) {
      const x = (q.getX(i) + q.getX(i + 1) + q.getX(i + 2)) / 3,
        z = (q.getZ(i) + q.getZ(i + 1) + q.getZ(i + 2)) / 3,
        k = Math.floor(((Math.atan2(z, x) / (2 * Math.PI) + 1) % 1) * 10) % 2 ? A : B;
      for (let j = 0; j < 3; j++) c.setXYZ(i + j, k.r, k.g, k.b);
    }
    return merge([
      geo,
      box([1.7, 1.2, 1.7], [0, -9, 0], '#b9793f', '#7d4a22', 0.25),
      ...[-0.7, 0.7].flatMap(x =>
        [-0.7, 0.7].map(z => tube(0.03, 0.03, 2.6, [x, -7.3, z], '#5b3a20', '#5b3a20', 4)),
      ),
    ]);
  };
  const kinds = [make('#d7263d', '#fff6ea'), make('#1f9d55', '#fff6ea'), make('#2f55c8', '#ffd166')],
    spots = [
      [-60, 58, -190, 1.5],
      [150, 78, -230, 1.8],
      [240, 52, -60, 1.3],
      [260, 86, 90, 1.7],
      [-230, 66, -110, 1.5],
    ];
  return spots.map(([x, y, z, s], i) => {
    const m = new THREE.Mesh(kinds[i % 3], painted);
    m.position.set(x, y, z);
    m.scale.setScalar(s);
    m.name = 'Balloon';
    m.userData = { y, phase: i * 1.7 };
    scene.add(m);
    return m;
  });
}
