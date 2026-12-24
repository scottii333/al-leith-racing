// Plays with real touches, on a wide and on an upright phone: buttons, swipes, pause, leaving the page and coming back.
import { launch, game } from './browser.mjs';
const b = await launch();
let bad = 0;
const say = (name, ok, extra = '') => {
  if (!ok) bad++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`);
};
await Promise.all(
  [
    ['wide', [844, 390]],
    ['upright', [390, 844]],
  ].map(async ([name, size]) => {
    const p = await game(b, size, 'quality=low'),
      c = await p.context().newCDPSession(p),
      up = name === 'upright';
    const lane = () => p.evaluate(() => alrGame.race.player.target),
      state = () => p.evaluate(() => alrGame.state);
    // A swipe in the game's own directions; on an upright phone the game is turned, so its right is the screen's down.
    const swipe = async (dx, dy) => {
      const [x, y] = up ? [-dy, dx] : [dx, dy],
        [X, Y] = up ? [200, 422] : [422, 200];
      await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: X, y: Y }] });
      for (let i = 1; i <= 4; i++)
        await c.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x: X + (x * i) / 4, y: Y + (y * i) / 4 }],
        });
      await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    const tap = async id => {
      const r = await p.evaluate(i => {
        const q = document.getElementById(i).getBoundingClientRect();
        return [q.x + q.width / 2, q.y + q.height / 2, q.width, q.height];
      }, id);
      await p.touchscreen.tap(r[0], r[1]);
      return r;
    };
    await tap('play');
    await p.waitForFunction(() => alrGame.state === 'race', null, { timeout: 15000 });
    await p.waitForTimeout(500);
    const a = await lane();
    const size1 = await tap('in');
    const l1 = await lane();
    await tap('out');
    await tap('out');
    const l2 = await lane();
    say(
      `${name}: lane buttons`,
      l1 === a - 1 && l2 === a + 1,
      `${a} > ${l1} > ${l2}, button ${size1[2].toFixed(0)} px`,
    );
    await swipe(-46, 4);
    const l3 = await lane();
    await swipe(46, -4);
    const l4 = await lane();
    say(`${name}: swipe left and right`, l3 === l2 - 1 && l4 === l2, `${l2} > ${l3} > ${l4}`);
    await tap('jump');
    const j = await p.evaluate(() => alrGame.race.player.jumps);
    await p.waitForFunction(() => !alrGame.race.player.air);
    await swipe(3, -60);
    const j2 = await p.evaluate(() => alrGame.race.player.jumps);
    say(`${name}: jump button and swipe up`, j === 1 && j2 === 2, `${j}, ${j2}`);
    const empty = await p.evaluate(() => {
      alrGame.act.sprint();
      return alrGame.race.player.sprinting;
    });
    await p.evaluate(() => {
      alrGame.race.player.meter = 8;
    });
    await p.waitForTimeout(80);
    await tap('sprint');
    const full = await p.evaluate(() => alrGame.race.player.sprinting);
    say(`${name}: boost works only when full`, empty === 0 && full > 2);
    await tap('pause');
    const d1 = await p.evaluate(() => alrGame.race.player.d);
    await p.waitForTimeout(500);
    const d2 = await p.evaluate(() => alrGame.race.player.d);
    await tap('resume');
    await p.waitForTimeout(400);
    const d3 = await p.evaluate(() => alrGame.race.player.d);
    say(
      `${name}: pause holds and resume goes on`,
      d1 === d2 && d3 > d2 + 2 && d3 < d2 + 12,
      `${d1.toFixed(1)} ${d2.toFixed(1)} ${d3.toFixed(1)}`,
    );
    await p.evaluate(() => {
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await p.waitForTimeout(150);
    const shown = await p.isVisible('#settings'),
      quiet = await p.evaluate(() => alrGame.sound.ctx.state);
    await p.evaluate(() => {
      Object.defineProperty(document, 'hidden', { value: false, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    say(`${name}: leaving the page pauses the race and the sound`, shown && quiet === 'suspended', quiet);
    await tap('quit');
    say(`${name}: leave goes to the menu`, (await state()) === 'menu' && (await p.isVisible('#play')));
    const sizes = await p.evaluate(() =>
      [...document.querySelectorAll('button')]
        .filter(e => e.offsetWidth)
        .map(e => [e.id || e.textContent, e.offsetWidth, e.offsetHeight])
        .filter(x => x[1] < 44 || x[2] < 44),
    );
    say(`${name}: every menu button is at least 44 px`, !sizes.length, JSON.stringify(sizes));
    const real = p.problems.filter(x => !/404/.test(x));
    say(`${name}: no errors`, !real.length, real.join(' | '));
    await p.close();
  }),
);
await b.close();
process.exit(bad ? 1 : 0);
