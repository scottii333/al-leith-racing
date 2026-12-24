// Plays a race in real time with the sound on and checks that every sound the game asks for exists and really plays.
import { launch, game } from './browser.mjs';
const b = await launch(),
  p = await game(b, [844, 390], 'quality=low&auto=average');
await p.evaluate(() => {
  const s = alrGame.sound,
    was = s.play.bind(s);
  window.asked = {};
  window.missing = new Set();
  s.play = (n, o) => {
    asked[n] = (asked[n] || 0) + 1;
    if (s.ready && !s.buffers[n]) missing.add(n);
    was(n, o);
  };
});
await p.click('#play');
await p.waitForTimeout(1500);
const start = await p.evaluate(() => ({
  state: alrGame.sound.ctx?.state,
  unpacked: Object.keys(alrGame.sound.buffers || {}).length,
  files: alrGame.sound.files.size,
}));
// Listens to the mixed sound and notes how loud it gets.
await p.evaluate(() => {
  const s = alrGame.sound,
    a = s.ctx.createAnalyser();
  a.fftSize = 2048;
  s.out.connect(a);
  const d = new Float32Array(2048);
  window.level = { peak: 0, quiet: 0, n: 0, sum: 0 };
  setInterval(() => {
    a.getFloatTimeDomainData(d);
    let m = 0,
      e = 0;
    for (const x of d) {
      m = Math.max(m, Math.abs(x));
      e += x * x;
    }
    level.peak = Math.max(level.peak, m);
    level.n++;
    level.sum += e / d.length;
    if (m < 0.002) level.quiet++;
  }, 50);
});
await p.waitForFunction(() => alrGame.state === 'result', null, { timeout: 75000 });
await p.waitForTimeout(500);
const r = await p.evaluate(() => ({
  asked,
  missing: [...missing],
  loops: Object.keys(alrGame.sound.loops),
  peak: level.peak.toFixed(2),
  average: (10 * Math.log10(level.sum / level.n)).toFixed(1) + ' dB',
  silentMoments: level.quiet + ' of ' + level.n,
}));
console.log(JSON.stringify(start), JSON.stringify(r), p.problems.join(' | ') || 'no errors');
const bad = [
  r.peak > 0.98 && 'too loud: it would crackle',
  r.missing.length && 'sounds missing',
  start.unpacked < start.files && 'sounds that would not open',
  p.problems.length && 'errors',
].filter(Boolean);
console.log(bad.length ? 'FAIL ' + bad.join(', ') : 'PASS');
await b.close();
process.exitCode = bad.length ? 1 : 0;
