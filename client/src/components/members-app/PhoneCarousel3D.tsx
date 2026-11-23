"use client";

/* eslint-disable react-hooks/immutability -- three.js moves its objects in place on every frame, which is how it is meant to be used. React never renders these objects, so changing them cannot leave the page out of date. */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  useEffect,
  useMemo,
  useRef,
  type PointerEvent,
  type RefObject,
} from "react";
import * as THREE from "three";

import { SCREEN_H, SCREEN_W, type Theme } from "./draw-screens";

/** The scene matches the page: its haze is the page colour, the rail is ink on a light page and sand on a dark one. */
const SCENE: Record<
  Theme,
  { fog: string; rail: string; ground: [number, string][]; shadow: number }
> = {
  light: {
    fog: "#fdfbf6",
    rail: "#1d3456",
    ground: [
      [0.08, "rgba(113,117,57,.18)"],
      [0.6, "rgba(57,95,140,.1)"],
      [1, "rgba(253,251,246,0)"],
    ],
    shadow: 0.45,
  },
  dark: {
    fog: "#0b1830",
    rail: "#f0e6d2",
    ground: [
      [0.08, "rgba(173,177,110,.22)"],
      [0.6, "rgba(41,72,112,.18)"],
      [1, "rgba(6,13,28,0)"],
    ],
    shadow: 1,
  },
};

/** A third of a turn: the three phones sit evenly around the carousel. */
const STEP = (Math.PI * 2) / 3;
const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

type Motion = {
  rot: number;
  target: number;
  dragging: boolean;
  pointerX: number;
  pointerY: number;
};

type Props = {
  canvases: HTMLCanvasElement[];
  paint: number;
  index: number;
  theme: Theme;
  reduceMotion: boolean;
  running: boolean;
  label: string;
  onPick: (index: number) => void;
  onTouch: () => void;
};

/**
 * Three phones on a turning carousel inside a racecourse rail, showing the
 * app's screens. Loaded only in the browser, after the page has appeared.
 */
export default function PhoneCarousel3D({
  canvases,
  paint,
  index,
  theme,
  reduceMotion,
  running,
  label,
  onPick,
  onTouch,
}: Props) {
  const motion = useRef<Motion>({
    rot: 0,
    target: 0,
    dragging: false,
    pointerX: 0,
    pointerY: 0,
  });
  const drag = useRef({ id: -1, startX: 0, startRot: 0 });

  useEffect(() => {
    const m = motion.current;
    m.target = m.rot + wrapAngle(-index * STEP - m.rot);
    if (reduceMotion) m.rot = m.target;
  }, [index, reduceMotion]);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    drag.current = {
      id: event.pointerId,
      startX: event.clientX,
      startRot: motion.current.rot,
    };
    motion.current.dragging = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    onTouch();
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const m = motion.current;
    m.pointerX = ((event.clientX - box.left) / box.width) * 2 - 1;
    m.pointerY = ((event.clientY - box.top) / box.height) * 2 - 1;
    if (!m.dragging || event.pointerId !== drag.current.id) return;
    m.rot =
      drag.current.startRot +
      ((event.clientX - drag.current.startX) / box.width) * 3.2;
    m.target = m.rot;
  };

  const endDrag = () => {
    const m = motion.current;
    if (!m.dragging) return;
    m.dragging = false;
    m.target = Math.round(m.rot / STEP) * STEP;
    onPick(((Math.round(-m.rot / STEP) % 3) + 3) % 3);
  };

  return (
    <div
      role="img"
      aria-label={label}
      className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={() => {
        motion.current.pointerX = 0;
        motion.current.pointerY = 0;
      }}
    >
      <Canvas
        flat
        dpr={[1, 2]}
        frameloop={running ? "always" : "never"}
        camera={{ fov: 30, position: [0, 0.7, 5.6], near: 0.1, far: 50 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
      >
        <Scene
          canvases={canvases}
          paint={paint}
          theme={theme}
          motion={motion}
          reduceMotion={reduceMotion}
        />
      </Canvas>
    </div>
  );
}

function Scene({
  canvases,
  paint,
  theme,
  motion,
  reduceMotion,
}: {
  canvases: HTMLCanvasElement[];
  paint: number;
  theme: Theme;
  motion: RefObject<Motion>;
  reduceMotion: boolean;
}) {
  const gl = useThree((state) => state.gl);
  const built = useMemo(
    () => buildScene(canvases, gl.capabilities.getMaxAnisotropy()),
    [canvases, gl],
  );

  useEffect(() => () => built.dispose(), [built]);
  useEffect(() => {
    for (const texture of built.textures) texture.needsUpdate = true;
  }, [paint, built]);
  useEffect(() => built.setTheme(theme), [theme, built]);

  useFrame(({ camera, clock, size }) => {
    const t = clock.elapsedTime;
    const m = motion.current;
    if (!m.dragging) m.rot += (m.target - m.rot) * (reduceMotion ? 1 : 0.075);

    built.phones.forEach((phone, i) => {
      const angle = wrapAngle(phone.base + m.rot);
      const front = Math.cos(angle);
      const x = Math.sin(angle) * 1.5;
      const z = (front - 1) * 1.1;
      const bob = reduceMotion ? 0 : Math.sin(t * 1.1 + i * 2.1) * 0.035;
      const scale = 0.8 + 0.1 * (front + 1);
      phone.body.position.set(x, 0.12 + bob, z);
      phone.body.rotation.set(
        reduceMotion ? 0 : Math.sin(t * 0.7 + i) * 0.02,
        angle * 0.3,
        0,
      );
      phone.body.scale.setScalar(scale);
      phone.shadow.position.set(x, FLOOR + 0.002, z + 0.05);
      phone.shadow.scale.setScalar(scale);
      (phone.shadow.material as THREE.MeshBasicMaterial).opacity =
        (0.55 + 0.35 * front) * SCENE[theme].shadow;
    });
    built.rail.rotation.y = m.rot * 0.35 + (reduceMotion ? 0 : t * 0.03);

    // A taller-than-wide box (a phone held upright) needs the camera further back to fit the phones.
    camera.position.z = size.width / size.height < 0.95 ? 6.8 : 5.6;
    const aimX = reduceMotion ? 0 : m.pointerX * 0.35;
    const aimY = 0.7 + (reduceMotion ? 0 : -m.pointerY * 0.15);
    camera.position.x += (aimX - camera.position.x) * 0.05;
    camera.position.y += (aimY - camera.position.y) * 0.05;
    camera.lookAt(0, -0.05, 0);
  });

  return (
    <>
      <fog attach="fog" args={[SCENE[theme].fog, 8.5, 16]} />
      <hemisphereLight args={["#f0e6d2", "#0b1830", 1.7]} />
      <directionalLight
        position={[2.5, 4, 5]}
        intensity={3.5}
        color="#fff3dc"
      />
      <directionalLight
        position={[-4, 1.5, -3]}
        intensity={5}
        color="#c8605c"
      />
      <directionalLight
        position={[4, -1, -2]}
        intensity={2.8}
        color="#adb16e"
      />
      <primitive object={built.group} />
    </>
  );
}

const FLOOR = -1.1;
// iPhone 18 Pro, from Apple's specifications: 71.9 × 150.0 × 8.75 mm, a 6.3-inch screen.
// The scene works in its own units, so millimetres are scaled to a 1.04-wide phone.
const MM = 1.04 / 71.9;
const PHONE_W = 71.9 * MM;
const PHONE_H = 150.0 * MM;
const PHONE_D = 8.75 * MM;
const BEVEL = 1.6 * MM;
const SCREEN_WIDTH = 66.9 * MM;
const SCREEN_HEIGHT = (SCREEN_WIDTH * SCREEN_H) / SCREEN_W;

function roundedRect(w: number, h: number, r: number) {
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

function glowTexture(stops: [number, string][]) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const c = canvas.getContext("2d");
  if (c) {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    for (const [at, color] of stops) g.addColorStop(at, color);
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Builds the phones, rail, winning post and ground once; the frame loop only moves them. */
function buildScene(canvases: HTMLCanvasElement[], anisotropy: number) {
  const group = new THREE.Group();

  const bodyGeometry = new THREE.ExtrudeGeometry(
    roundedRect(PHONE_W - 2 * BEVEL, PHONE_H - 2 * BEVEL, 10.5 * MM),
    {
      depth: PHONE_D - 2 * BEVEL,
      bevelEnabled: true,
      bevelThickness: BEVEL,
      bevelSize: BEVEL,
      bevelSegments: 6,
      curveSegments: 24,
    },
  );
  bodyGeometry.translate(0, 0, -(PHONE_D - 2 * BEVEL) / 2);
  const screenGeometry = new THREE.ShapeGeometry(
    roundedRect(SCREEN_WIDTH, SCREEN_HEIGHT, 9.2 * MM),
    24,
  );
  // A shape's texture coordinates follow its outline, so they are reset to cover the screen exactly once.
  const position = screenGeometry.attributes.position;
  const uv = screenGeometry.attributes.uv;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(
      i,
      (position.getX(i) + SCREEN_WIDTH / 2) / SCREEN_WIDTH,
      (position.getY(i) + SCREEN_HEIGHT / 2) / SCREEN_HEIGHT,
    );
  }
  uv.needsUpdate = true;
  // Burgundy, one of the iPhone 18 Pro's four colours, and the closest to the Al Leith red.
  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: "#4a1a26",
    metalness: 0.55,
    roughness: 0.38,
  });
  const glassGeometry = new THREE.ShapeGeometry(
    roundedRect(PHONE_W - 1.4 * MM, PHONE_H - 1.4 * MM, 11.2 * MM),
    24,
  );
  const glassMaterial = new THREE.MeshStandardMaterial({
    color: "#05070b",
    metalness: 0.2,
    roughness: 0.12,
  });
  // Left: Action button, volume up, volume down. Right: side button, and Camera Control lower down.
  // Each is [side, centre in mm from the top, length in mm]; positions are approximate.
  const cameraControlMaterial = new THREE.MeshStandardMaterial({
    color: "#15171c",
    metalness: 0.3,
    roughness: 0.1,
  });
  const buttons = (
    [
      [-1, 32, 8, bodyMaterial],
      [-1, 50, 13, bodyMaterial],
      [-1, 66, 13, bodyMaterial],
      [1, 55, 20, bodyMaterial],
      [1, 105, 17, cameraControlMaterial],
    ] as const
  ).map(([side, fromTop, length, material]) => {
    const button = new THREE.Mesh(
      new THREE.BoxGeometry(1.2 * MM, length * MM, 2.6 * MM),
      material,
    );
    button.position.set(
      side * (PHONE_W / 2 + 0.4 * MM),
      (75 - fromTop) * MM,
      0,
    );
    return button;
  });
  const shadowTexture = glowTexture([
    [0, "rgba(0,0,0,.75)"],
    [1, "rgba(0,0,0,0)"],
  ]);
  const shadowGeometry = new THREE.PlaneGeometry(1.5, 0.5);

  const textures = canvases.map((canvas) => {
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = anisotropy;
    return texture;
  });

  const phones = textures.map((texture, i) => {
    const body = new THREE.Group();
    body.add(new THREE.Mesh(bodyGeometry, bodyMaterial));
    const glass = new THREE.Mesh(glassGeometry, glassMaterial);
    glass.position.z = PHONE_D / 2 + 0.0008;
    body.add(glass, ...buttons.map((button) => button.clone()));
    const screen = new THREE.Mesh(
      screenGeometry,
      new THREE.MeshBasicMaterial({ map: texture }),
    );
    screen.position.z = PHONE_D / 2 + 0.0016;
    body.add(screen);
    const shadow = new THREE.Mesh(
      shadowGeometry,
      new THREE.MeshBasicMaterial({
        map: shadowTexture,
        transparent: true,
        depthWrite: false,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    group.add(body, shadow);
    return { body, shadow, base: i * STEP };
  });

  // The white running rail on its posts, and the red-and-white winning post.
  const rail = new THREE.Group();
  const railMaterials: (THREE.LineBasicMaterial | THREE.MeshBasicMaterial)[] =
    [];
  const railMaterial = <
    T extends THREE.LineBasicMaterial | THREE.MeshBasicMaterial,
  >(
    material: T,
  ) => {
    railMaterials.push(material);
    return material;
  };
  const RX = 3.3;
  const RZ = 2.3;
  for (const [drop, opacity] of [
    [0, 0.55],
    [-0.16, 0.25],
  ]) {
    const points = new THREE.EllipseCurve(0, 0, RX, RZ, 0, Math.PI * 2)
      .getPoints(180)
      .map((p) => new THREE.Vector3(p.x, FLOOR + 0.34 + drop, p.y));
    rail.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(points),
        railMaterial(
          new THREE.LineBasicMaterial({ transparent: true, opacity }),
        ),
      ),
    );
  }
  const POSTS = 64;
  const posts = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.018, 0.34, 0.018),
    railMaterial(
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5 }),
    ),
    POSTS,
  );
  const matrix = new THREE.Matrix4();
  for (let k = 0; k < POSTS; k++) {
    const a = (k / POSTS) * Math.PI * 2;
    matrix.makeTranslation(Math.cos(a) * RX, FLOOR + 0.17, Math.sin(a) * RZ);
    posts.setMatrixAt(k, matrix);
  }
  rail.add(posts);

  const winningPost = new THREE.Group();
  const stripe = new THREE.CylinderGeometry(0.03, 0.03, 0.13, 10);
  const red = new THREE.MeshBasicMaterial({ color: "#ac3732" });
  const white = new THREE.MeshBasicMaterial({ color: "#f0e6d2" });
  for (let s = 0; s < 6; s++) {
    const piece = new THREE.Mesh(stripe, s % 2 ? white : red);
    piece.position.y = FLOOR + 0.065 + s * 0.13;
    winningPost.add(piece);
  }
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(0.11, 24),
    new THREE.MeshBasicMaterial({ color: "#ac3732", side: THREE.DoubleSide }),
  );
  disc.position.y = FLOOR + 0.86;
  winningPost.add(disc);
  const postAngle = Math.PI * 1.32;
  winningPost.position.set(
    Math.cos(postAngle) * (RX + 0.12),
    0,
    Math.sin(postAngle) * (RZ + 0.12),
  );
  rail.add(winningPost);
  group.add(rail);

  const groundTextures = {
    light: glowTexture(SCENE.light.ground),
    dark: glowTexture(SCENE.dark.ground),
  };
  const groundMaterial = new THREE.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
  });
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 5.5),
    groundMaterial,
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = FLOOR - 0.001;
  group.add(ground);

  const dispose = () => {
    group.traverse((object) => {
      const mesh = object as THREE.Mesh;
      mesh.geometry?.dispose();
      const materials = Array.isArray(mesh.material)
        ? mesh.material
        : mesh.material
          ? [mesh.material]
          : [];
      for (const material of materials) {
        (material as THREE.MeshBasicMaterial).map?.dispose();
        material.dispose();
      }
    });
    for (const texture of textures) texture.dispose();
    groundTextures.light.dispose();
    groundTextures.dark.dispose();
  };

  const setTheme = (theme: Theme) => {
    for (const material of railMaterials) material.color.set(SCENE[theme].rail);
    groundMaterial.map = groundTextures[theme];
    groundMaterial.needsUpdate = true;
  };

  return { group, phones, rail, textures, dispose, setTheme };
}
