// Packs the whole game (page, code, models, sounds) into one file for the phone app, so it starts without internet.
// Run "npm run build" after every change to the game. Another place for the file can be given: node build.mjs <file>.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sourceMark } from './source-mark.mjs';

const HERE = dirname(fileURLToPath(import.meta.url)),
  OUT = process.argv[2] || join(HERE, '../mobile/src/assets/game/race-game.html');
const KIND = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.glb': 'model/gltf-binary',
  '.json': 'application/json',
  '.mp3': 'audio/mpeg',
  '.ttf': 'font/ttf',
};
const read = path => readFileSync(join(HERE, path)),
  inline = path => `data:${KIND[extname(path)]};base64,${read(path).toString('base64')}`;

const code = (
  await build({
    entryPoints: [join(HERE, 'js/main.js')],
    bundle: true,
    minify: true,
    format: 'iife',
    target: ['safari16.4', 'chrome111'],
    alias: { three: join(HERE, 'vendor/three/three.module.js') },
    legalComments: 'inline',
    write: false,
  })
).outputFiles[0].text.replaceAll('</script', '<\\/script');
const style = read('game.css')
  .toString()
  .replace('assets/fraunces-700.ttf', inline('assets/fraunces-700.ttf'));

// Every file the code asks for by name. The logo and the title font are already inside the page.
const files = ['models', 'sound']
  .flatMap(folder =>
    readdirSync(join(HERE, 'assets', folder))
      .filter(f => KIND[extname(f)])
      .sort()
      .map(f => `assets/${folder}/${f}`),
  )
  .concat('assets/logo.png');
const packed = files
  .map(
    f =>
      `<script type="text/plain" data-file="${f}" data-kind="${KIND[extname(f)]}">${read(f).toString('base64')}</script>`,
  )
  .join('\n');

// The page may run only this one script and may not reach the internet at all.
const rules = `default-src 'none'; script-src 'sha256-${createHash('sha256').update(code).digest('base64')}'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src data: blob:; media-src data: blob:`;
const swap = (page, from, to) => {
  if (page.split(from).length !== 2) throw new Error('The page changed; build.mjs no longer finds: ' + from);
  return page.replace(from, () => to);
};
let page = read('index.html').toString();
page = swap(
  page,
  '<meta charset="utf-8">',
  `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${rules}">\n<meta name="game-source" content="${sourceMark(HERE)}">`,
);
page = swap(page, '<link rel="stylesheet" href="game.css">', `<style>${style}</style>`);
page = page
  .replace(/<script type="importmap">.*<\/script>\n/, '')
  .replace(/<meta name="claude:search".*\n/, '')
  .replaceAll('src="assets/logo.png"', () => `src="${inline('assets/logo.png')}"`);
page = swap(page, '<script type="module" src="js/main.js"></script>', `${packed}\n<script>${code}</script>`);
if (/(src|href)="(?!data:)/.test(page.replace(/<script[\s\S]*?<\/script>/g, '')))
  throw new Error('The page still points to a file outside itself.');
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, page);
console.log(
  `${OUT}\n${(page.length / 1048576).toFixed(2)} MB: code ${(code.length / 1024).toFixed(0)} KB, ${files.length} files`,
);
