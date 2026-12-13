/**
 * Makes the bottom menus' icon pictures (decision 0056). The tab icons are 3D, rendered by Blender
 * from Phosphor's solid drawings with scripts/tab-icons-3d.py; the trainers' + stays flat. Run from
 * mobile/ with `node scripts/make-tab-icons.mjs` (Blender 5.3 or later must be installed; set
 * BLENDER to its path if `blender` is not on the command line).
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, mkdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import sharp from 'sharp';

const PHOSPHOR = path.resolve('node_modules/@phosphor-icons/core/assets');
const OUT = path.resolve('src/assets/icons/tabs');
const tokens = JSON.parse(readFileSync('src/constants/tokens.json', 'utf8'));

// Phosphor's name for each tab's icon (phosphoricons.com).
const TABS = [
  'house',
  'users-three',
  'trophy',
  'magnifying-glass',
  'play-circle',
  'calendar-blank',
  'horse',
  'user-circle',
];
// Each picture is 28 points; the 3D shape fills 26 of them, like Midline Hub's 30 of 32.
const SIZE = 28;
const ART = 26;
const FINISHES = ['light-off', 'light-on', 'dark-off', 'dark-on'];
// Android picks from all five sizes, iPhone from 1x, 2x and 3x.
const SCALES = { '': 1, '@1.5x': 1.5, '@2x': 2, '@3x': 3, '@4x': 4 };

function renderIn3d() {
  const renders = mkdtempSync(path.join(os.tmpdir(), 'tab-icons-'));
  const blender = process.env.BLENDER ?? 'blender';
  const run = spawnSync(
    blender,
    [
      '-b',
      '--factory-startup',
      '-P',
      'scripts/tab-icons-3d.py',
      '--',
      path.join(PHOSPHOR, 'fill'),
      renders,
      JSON.stringify(TABS),
    ],
    { stdio: 'inherit' },
  );
  if (run.status !== 0) throw new Error(`Blender stopped (${run.error ?? run.status}).`);
  return renders;
}

/** Crops a render to its visible shape and centres it in a square picture of the menu's size. */
async function sizeRender(file, out, px) {
  const art = Math.round((ART / SIZE) * px);
  const edge = Math.floor((px - art) / 2);
  const shape = await sharp(file)
    .trim()
    .resize(art, art, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .toBuffer();
  await sharp(shape)
    .extend({
      top: edge,
      bottom: px - art - edge,
      left: edge,
      right: px - art - edge,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUT, out));
}

function flatPlus(colour) {
  return readFileSync(path.join(PHOSPHOR, 'fill/plus-circle-fill.svg'), 'utf8').replace(
    'fill="currentColor"',
    `fill="${colour}"`,
  );
}

/** The + as a ready-coloured picture: the theme's primary circle with the plus in the colour on top of it. */
function colouredPlus(scheme) {
  const { primary, 'on-primary': onPrimary } = tokens.colors[scheme];
  const circle = `<circle cx="128" cy="128" r="80" fill="${onPrimary}"/>`;
  return flatPlus(primary).replace(/<svg([^>]*)>/, `<svg$1>${circle}`);
}

function saveSvg(svg, file, px) {
  return sharp(Buffer.from(svg), { density: 72 * (px / 256) * 8 })
    .resize(px, px)
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUT, file));
}

const renders = renderIn3d();
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const [suffix, scale] of Object.entries(SCALES)) {
  const px = Math.round(SIZE * scale);
  for (const name of TABS) {
    for (const finish of FINISHES) {
      await sizeRender(
        path.join(renders, `${name}-${finish}.png`),
        `${name}-${finish}${suffix}.png`,
        px,
      );
    }
  }
  // Android tints the white + itself; iPhone's glass bar would draw it black, so it gets coloured ones.
  await saveSvg(flatPlus('#ffffff'), `plus-circle-fill${suffix}.png`, px);
  for (const scheme of ['light', 'dark']) {
    await saveSvg(colouredPlus(scheme), `plus-${scheme}${suffix}.png`, px);
  }
}
rmSync(renders, { recursive: true, force: true });
