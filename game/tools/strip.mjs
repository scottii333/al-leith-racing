// Films the player from the side, step by step, to look at the legs, the jump and the landing. Usage: strip.mjs out.png fromMetre stepSeconds count [1 = side, 0 = as the player sees it]
import { launch, game } from './browser.mjs';
const [out, from = '144', gap = '0.1', count = '12', side = '1'] = process.argv.slice(2);
const b = await launch(),
  p = await game(b, [420, 300], 'quality=high&auto=good');
await p.evaluate(
  ({ from }) => {
    const g = alrGame;
    g.still = true;
    g.begin();
    let n = 0;
    while ((g.state === 'count' || (g.state === 'race' && g.race.player.d < +from)) && n++ < 9000)
      g.tick(1 / 60);
    document.getElementById('hud').style.visibility = 'hidden';
    document.getElementById('loading').hidden = true;
    document.getElementById('count').replaceChildren();
  },
  { from },
);
const { mkdirSync } = await import('node:fs');
const { execFileSync } = await import('node:child_process');
const dir = process.env.STRIP || 'tools/work/strip';
mkdirSync(dir, { recursive: true });
for (let i = 0; i < +count; i++) {
  await p.evaluate(
    ({ gap, side }) => {
      const g = alrGame;
      for (let k = 0; k < Math.round(gap * 60); k++) g.tick(1 / 60);
      const r = g.runners[0].p,
        c = g.camera;
      if (side) {
        c.position.set(r.x - r.tz * 5.2 * side + r.tx * 0.6, 1.6, r.z + r.tx * 5.2 * side + r.tz * 0.6);
        c.lookAt(r.x, 1.35, r.z);
        c.fov = 42;
        c.updateProjectionMatrix();
      }
      g.renderer.render(g.scene, c);
    },
    { gap: +gap, side: +side },
  );
  await p.screenshot({ path: `${dir}/${String(i).padStart(2, '0')}.png` });
}
await b.close();
execFileSync('ffmpeg', [
  '-loglevel',
  'error',
  '-y',
  '-i',
  `${dir}/%02d.png`,
  '-vf',
  `tile=4x${Math.ceil(count / 4)}`,
  '-frames:v',
  '1',
  out,
]);
