// Opens the game in a hidden browser for the checks. It borrows Playwright from the website's folder (run npm ci there once).
import { createRequire } from 'node:module';
const { chromium } = createRequire(
  process.env.PLAYWRIGHT_FROM || new URL('../../client/package.json', import.meta.url),
)('@playwright/test');
export const launch = () =>
  chromium.launch({
    args: [
      '--use-angle=metal',
      '--enable-gpu',
      '--ignore-gpu-blocklist',
      '--autoplay-policy=no-user-gesture-required',
    ],
  });
export async function game(b, [width, height], query = 'auto=good', scale = 1) {
  const p = await b.newPage({ viewport: { width, height }, deviceScaleFactor: scale, hasTouch: true });
  p.problems = [];
  p.on('console', m => {
    if (m.type() === 'error') p.problems.push(m.text().slice(0, 300));
  });
  p.on('pageerror', e => p.problems.push('PAGE ' + e.message));
  await p.goto('http://127.0.0.1:8095/?' + query);
  await p.waitForFunction(() => window.alrGame?.state === 'menu', null, { timeout: 60000 });
  return p;
}
