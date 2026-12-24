// Rides whole races on many screen sizes and measures, step by step, that the player's horse and rider are always wholly in view,
// near the middle, clear of the buttons, never hidden behind anything, and that the next row can be seen in time.
import { launch, game } from './browser.mjs';
const SIZES = {
  'iPhone SE': [667, 375],
  'iPhone 17 Pro Max': [956, 440],
  'iPhone 13 mini': [812, 375],
  'Pixel 8': [915, 412],
  'small Android': [640, 360],
  'long Android': [960, 400],
  tablet: [1180, 820],
  fold: [884, 768],
};
const b = await launch();
let bad = 0;
await Promise.all(
  Object.entries(SIZES).map(async ([name, size], n) => {
    const p = await game(b, size, 'quality=low&auto=' + (n % 2 ? 'average' : 'good'));
    const r = await p.evaluate(async () => {
      const g = alrGame,
        T = g.THREE,
        v = new T.Vector3(),
        W = g.renderer.domElement.clientWidth,
        H = g.renderer.domElement.clientHeight,
        out = {
          n: 0,
          minX: 1e9,
          maxX: -1e9,
          minY: 1e9,
          maxY: -1e9,
          off: 0,
          tall: [1e9, 0],
          hidden: 0,
          buttons: 0,
          ahead: 0,
          rows: 0,
          late: 0,
        };
      const boxes = ['in', 'out', 'jump', 'sprint', 'leaders', 'map'].map(i => [
        i,
        () => document.getElementById(i).getBoundingClientRect(),
      ]);
      const ray = new T.Raycaster(),
        seenRow = new Map();
      g.still = true;
      g.begin();
      let k = 0;
      const rects = {};
      const solid = g.scene.children.filter(o =>
        ['Stalls', 'Winning post', 'Boards', 'palm', 'Flag poles', 'Lamps', 'Giant screen'].includes(o.name),
      );
      while (g.state !== 'finish' && k++ < 6000) {
        g.tick(1 / 60);
        if (g.state !== 'race' || k % 6) continue;
        if (!rects.jump) for (const [i, f] of boxes) rects[i] = f();
        const me = g.runners[0];
        g.camera.updateMatrixWorld();
        g.camera.matrixWorldInverse.copy(g.camera.matrixWorld).invert();
        me.group.updateMatrixWorld(true);
        const b = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 };
        for (const x of [-0.45, 0.45])
          for (const y of [0, 2.75])
            for (const z of [-1.35, 1.35]) {
              v.set(x, y + me.lift, z)
                .applyMatrix4(me.group.matrixWorld)
                .project(g.camera);
              const X = (v.x + 1) / 2,
                Y = (1 - v.y) / 2;
              b.x0 = Math.min(b.x0, X);
              b.x1 = Math.max(b.x1, X);
              b.y0 = Math.min(b.y0, Y);
              b.y1 = Math.max(b.y1, Y);
            }
        out.n++;
        out.minX = Math.min(out.minX, b.x0);
        out.maxX = Math.max(out.maxX, b.x1);
        out.minY = Math.min(out.minY, b.y0);
        out.maxY = Math.max(out.maxY, b.y1);
        out.off = Math.max(out.off, Math.abs((b.x0 + b.x1) / 2 - 0.5));
        const tall = b.y1 - b.y0;
        out.tall = [Math.min(out.tall[0], tall), Math.max(out.tall[1], tall)];
        for (const i in rects) {
          const q = rects[i];
          if (q.width && b.x0 * W < q.right && b.x1 * W > q.left && b.y0 * H < q.bottom && b.y1 * H > q.top)
            out.buttons++;
        }
        if (k % 30 === 0) {
          v.set(0, 1.4, 0).applyMatrix4(me.group.matrixWorld);
          const far = v.distanceTo(g.camera.position);
          ray.set(g.camera.position, v.clone().sub(g.camera.position).normalize());
          ray.far = far - 1.6;
          if (ray.intersectObjects(solid, true).length) out.hidden++;
        }
        const row = g.race.rows[g.race.player.next];
        if (row && !seenRow.has(row.index)) {
          const it = alrGame.pieces.items.filter(i => i.piece.row === row.index);
          const all = it.every(i => {
            v.set(0, 0.6, 0).applyMatrix4(i.base).project(g.camera);
            return Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1;
          });
          if (all) {
            seenRow.set(row.index, row.d - me.at.d);
          }
        }
      }
      const list = [...seenRow.values()];
      out.rows = list.length;
      out.of = g.race.rows.length;
      out.ahead = Math.min(...list);
      return out;
    });
    const f = x => (x * 100).toFixed(0) + '%',
      ok =
        r.minX > 0.02 &&
        r.maxX < 0.98 &&
        r.minY > 0.02 &&
        r.maxY < 0.99 &&
        r.off < 0.12 &&
        !r.hidden &&
        !r.buttons &&
        r.rows === r.of &&
        r.ahead > 12;
    if (!ok) bad++;
    console.log(
      `${ok ? 'PASS' : 'FAIL'} ${name.padEnd(18)} ${size.join('x').padEnd(9)} looked ${r.n}x | sides ${f(r.minX)}-${f(r.maxX)} top ${f(r.minY)} foot ${f(r.maxY)} | off centre ${f(r.off)} | height ${f(r.tall[0])}-${f(r.tall[1])} | hidden ${r.hidden} | under buttons ${r.buttons} | rows seen whole ${r.rows}/${r.of}, nearest ${r.ahead.toFixed(0)} m before${p.problems.length ? ' | ' + p.problems[0] : ''}`,
    );
    await p.close();
  }),
);
await b.close();
process.exit(bad ? 1 : 0);
