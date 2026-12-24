// The animated-film look: soft wrapped light, a warm rim on every edge, and shapes painted with gentle gradients instead of heavy textures.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/three/utils/BufferGeometryUtils.js';

export const LOOK = {
  sun: new THREE.Color(0xffdcaa),
  sky: new THREE.Color(0xc4dcff),
  bounce: new THREE.Color(0xd8c79a),
  rim: new THREE.Color(0xffe2b8),
  fog: new THREE.Color(0xffe0c6),
  sunFrom: new THREE.Vector3(-0.5, 0.62, -0.6).normalize(),
};
const rim = { value: LOOK.rim };

export function film(material, { edge = 0.35, wrap = 0.3 } = {}) {
  material.onBeforeCompile = shader => {
    shader.uniforms.rimColor = rim;
    shader.uniforms.fade = material.userData.fade ??= { value: 1 };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 rimColor; uniform float fade;')
      .replace(
        '#include <lights_lambert_pars_fragment>',
        THREE.ShaderChunk.lights_lambert_pars_fragment.replace(
          'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );',
          `float dotNL = saturate( ( dot( geometryNormal, directLight.direction ) + ${wrap.toFixed(2)} ) / ${(1 + wrap).toFixed(2)} );`,
        ),
      )
      .replace(
        '#include <opaque_fragment>',
        `
        if (fade < 0.99 && fract(dot(floor(gl_FragCoord.xy), vec2(0.7548, 0.5698))) > fade) discard;
        float edgeLight = pow( 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ), 3.0 );
        outgoingLight += rimColor * edgeLight * ${edge.toFixed(2)} * ( 0.35 + 0.65 * saturate( normal.y * 0.5 + 0.5 ) ) * ( 0.25 + diffuseColor.rgb );
        #include <opaque_fragment>`,
      );
  };
  material.customProgramCacheKey = () => `film-${edge}-${wrap}`;
  return material;
}

export const painted = film(new THREE.MeshLambertMaterial({ vertexColors: true }));
export const paintedBothSides = film(
  new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
);

const c1 = new THREE.Color(),
  c2 = new THREE.Color();
// Colours a shape from `low` at its foot to `high` at its top, which reads as soft shade without any extra light.
export function paint(geo, high, low = high) {
  geo = geo.index ? geo.toNonIndexed() : geo;
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox,
    pos = geo.attributes.position,
    col = new Float32Array(pos.count * 3);
  c1.set(low);
  c2.set(high);
  for (let i = 0; i < pos.count; i++) {
    const t = max.y > min.y ? (pos.getY(i) - min.y) / (max.y - min.y) : 1,
      s = t * t * (3 - 2 * t);
    col[i * 3] = c1.r + (c2.r - c1.r) * s;
    col[i * 3 + 1] = c1.g + (c2.g - c1.g) * s;
    col[i * 3 + 2] = c1.b + (c2.b - c1.b) * s;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.deleteAttribute('uv');
  return geo;
}
export const merge = list => mergeGeometries(list, false);

const M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(),
  P = new THREE.Vector3(),
  S = new THREE.Vector3();
export const matrix = (x, y, z, ry = 0, s = 1, rx = 0, rz = 0) =>
  M.compose(
    P.set(x, y, z),
    Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')),
    typeof s === 'number' ? S.set(s, s, s) : S.set(...s),
  ).clone();

const at = (geo, [x, y, z], ry = 0, rx = 0, rz = 0) => geo.applyMatrix4(matrix(x, y, z, ry, 1, rx, rz));
export function box(size, pos, high, low, round = 0, ry = 0, rx = 0, rz = 0) {
  return at(
    paint(round ? roundedBox(...size, round) : new THREE.BoxGeometry(...size), high, low),
    pos,
    ry,
    rx,
    rz,
  );
}
export const ball = (r, pos, high, low, squash = [1, 1, 1], detail = 2) =>
  at(
    paint(
      smooth(
        detail === 1.5 ? new THREE.SphereGeometry(r, 12, 7) : new THREE.IcosahedronGeometry(r, detail),
      ).scale(...squash),
      high,
      low,
    ),
    pos,
  );
export const tube = (r0, r1, h, pos, high, low, sides = 10, rx = 0, rz = 0, ry = 0) =>
  at(paint(new THREE.CylinderGeometry(r1, r0, h, sides, 1), high, low), pos, ry, rx, rz);

function smooth(geo) {
  const p = geo.attributes.position,
    n = new Float32Array(p.count * 3),
    v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    n.set([v.x, v.y, v.z], i * 3);
  }
  geo.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  return geo;
}

export function roundedBox(w, h, d, r) {
  const n = 4,
    geo = new THREE.BoxGeometry(1, 1, 1, n, n, n),
    p = geo.attributes.position,
    nor = geo.attributes.normal,
    v = new THREE.Vector3(),
    c = new THREE.Vector3();
  const half = [w / 2, h / 2, d / 2],
    cut = Math.min(r, ...half);
  // The outer ring of the grid is pulled onto the rounded corner; the middle stays flat.
  const map = (t, H) => {
    const k = Math.round((t + 0.5) * n);
    return k === 0 ? -H : k === n ? H : k === 1 ? -(H - cut * 0.55) : k === n - 1 ? H - cut * 0.55 : 0;
  };
  for (let i = 0; i < p.count; i++) {
    v.set(map(p.getX(i), half[0]), map(p.getY(i), half[1]), map(p.getZ(i), half[2]));
    c.set(...['x', 'y', 'z'].map((a, k) => Math.max(-half[k] + cut, Math.min(half[k] - cut, v[a]))));
    v.sub(c);
    const L = v.length();
    if (L > 1e-5) {
      v.multiplyScalar(1 / L);
      nor.setXYZ(i, v.x, v.y, v.z);
      v.multiplyScalar(Math.min(L, cut));
    }
    v.add(c);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return geo;
}

// Many copies of one shape, cut into groups round the course so the phone only draws the ones in view.
export function scatter(scene, geo, material, places, { sectors = 10, shadow = false, name = '' } = {}) {
  const bins = Array.from({ length: sectors }, () => []);
  for (const m of places) {
    const e = m.elements ?? m.matrix.elements;
    bins[Math.floor(((Math.atan2(e[14], e[12]) / (2 * Math.PI) + 1) % 1) * sectors)].push(m);
  }
  const out = [];
  for (const bin of bins)
    if (bin.length) {
      const mesh = new THREE.InstancedMesh(geo, material, bin.length);
      bin.forEach((m, i) => {
        mesh.setMatrixAt(i, m.matrix ?? m);
        if (m.color) mesh.setColorAt(i, m.color);
      });
      mesh.name = name;
      mesh.castShadow = shadow;
      mesh.computeBoundingSphere();
      mesh.matrixAutoUpdate = false;
      scene.add(mesh);
      out.push(mesh);
    }
  return out;
}

export function canvasTexture(w, h, draw, { repeat = false, aniso = 4 } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
