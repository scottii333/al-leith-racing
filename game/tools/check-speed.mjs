// Plays a real-time race and reports how many pictures a second the game draws, and how heavy the picture is.
import { launch, game } from './browser.mjs';
const b = await launch();
for (const [q, slow] of [
  ['high', 1],
  ['medium', 1],
  ['low', 1],
  ['high', 4],
]) {
  const p = await game(b, [956, 440], `quality=${q}&auto=good`, 3),
    c = await p.context().newCDPSession(p);
  await c.send('Emulation.setCPUThrottlingRate', { rate: slow });
  const r = await p.evaluate(async () => {
    const g = alrGame,
      t = [],
      cost = [];
    g.begin();
    let max = 0,
      tris = 0;
    const tick = performance.now();
    while (g.state !== 'finish' && performance.now() - tick < 12000) {
      const a = await new Promise(requestAnimationFrame);
      t.push(a);
      max = Math.max(max, g.renderer.info.render.calls);
      tris = Math.max(tris, g.renderer.info.render.triangles);
    }
    const d = t
      .slice(1)
      .map((x, i) => x - t[i])
      .sort((a, b) => a - b);
    return {
      frames: d.length,
      middle: d[d.length >> 1],
      worst1: d[Math.floor(d.length * 0.99)],
      over33: d.filter(x => x > 34).length,
      calls: max,
      tris,
    };
  });
  console.log(
    `${q.padEnd(6)} processor slowed ${slow}x: ${(1000 / r.middle).toFixed(0)} a second, slowest 1 in 100: ${r.worst1.toFixed(1)} ms, frames over 34 ms: ${r.over33} of ${r.frames}, up to ${r.calls} draws, ${(r.tris / 1000).toFixed(0)}k triangles`,
  );
  await p.close();
}
await b.close();
