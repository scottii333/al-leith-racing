/**
 * Makes the small copies of the win and team photos that lists show at thumbnail size
 * (docs/performance.md: an image is at most 2 times its shown size). Run from mobile/ with
 * `node scripts/make-thumbnails.mjs` after adding or changing a photo.
 */
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import sharp from 'sharp';

const tokens = JSON.parse(readFileSync('src/constants/tokens.json', 'utf8'));
// The largest thumbnail on screen, drawn on a phone with 3 pixels to a point.
const LARGEST = tokens.size.thumbLarge * 3;

const FOLDERS = ['src/assets/wins', 'src/assets/team'];

for (const folder of FOLDERS) {
  const out = path.join(folder, 'thumbs');
  mkdirSync(out, { recursive: true });
  for (const file of readdirSync(folder).filter((name) => name.endsWith('.jpg'))) {
    // The shorter side must cover the square thumbnail, so it decides the size.
    await sharp(path.join(folder, file))
      .resize({ width: LARGEST, height: LARGEST, fit: 'outside', withoutEnlargement: true })
      .jpeg({ quality: 80, mozjpeg: true })
      .toFile(path.join(out, file));
  }
  console.log(`Made the thumbnails in ${out}`);
}
