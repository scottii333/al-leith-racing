/**
 * Draws the bottom menus' icon pictures from Phosphor's own drawings (decision 0048). Run from mobile/
 * with `node scripts/make-tab-icons.mjs` after changing the list below.
 */
import { readFileSync, rmSync, mkdirSync } from 'node:fs';
import path from 'node:path';

import sharp from 'sharp';

const PHOSPHOR = path.resolve('node_modules/@phosphor-icons/core/assets');
const OUT = path.resolve('src/assets/icons/tabs');
const tokens = JSON.parse(readFileSync('src/constants/tokens.json', 'utf8'));

// Phosphor's name for each tab's icon (phosphoricons.com).
const TABS = [
  'house',
  'users-three',
  'game-controller',
  'trophy',
  'play-circle',
  'calendar-blank',
  'horse',
  'user-circle',
];
const SIZE = 28;
// The iPhone + is the menu's one action, so its circle is larger than a tab's icon (decision 0040).
const PLUS_SIZE = 44;
// Android picks from all five sizes, iPhone from 1x, 2x and 3x.
const SCALES = { '': 1, '@1.5x': 1.5, '@2x': 2, '@3x': 3, '@4x': 4 };

function drawing(name, weight, colour) {
  const file = weight === 'fill' ? `fill/${name}-fill.svg` : `regular/${name}.svg`;
  return readFileSync(path.join(PHOSPHOR, file), 'utf8').replace(
    'fill="currentColor"',
    `fill="${colour}"`,
  );
}

function save(svg, file, px) {
  return sharp(Buffer.from(svg), { density: 72 * (px / 256) * 8 })
    .resize(px, px)
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUT, file));
}

/**
 * The + as a ready-coloured picture: the theme's primary circle with the plus in the colour on top of it.
 * Phosphor leaves a margin around its circle; the picture is cut to the circle so it fills its size.
 */
function colouredPlus(scheme) {
  const { primary, 'on-primary': onPrimary } = tokens.colors[scheme];
  const circle = `<circle cx="128" cy="128" r="80" fill="${onPrimary}"/>`;
  return drawing('plus-circle', 'fill', primary)
    .replace('viewBox="0 0 256 256"', 'viewBox="24 24 208 208"')
    .replace(/<svg([^>]*)>/, `<svg$1>${circle}`);
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const [suffix, scale] of Object.entries(SCALES)) {
  const px = Math.round(SIZE * scale);
  for (const name of TABS) {
    await save(drawing(name, 'regular', '#ffffff'), `${name}${suffix}.png`, px);
    await save(drawing(name, 'fill', '#ffffff'), `${name}-fill${suffix}.png`, px);
  }
  // Android tints the white + itself; iPhone's glass bar would draw it black, so it gets coloured ones.
  await save(drawing('plus-circle', 'fill', '#ffffff'), `plus-circle-fill${suffix}.png`, px);
  for (const scheme of ['light', 'dark']) {
    await save(colouredPlus(scheme), `plus-${scheme}${suffix}.png`, Math.round(PLUS_SIZE * scale));
  }
}
