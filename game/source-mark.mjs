// A short mark of everything the packed game is made from, so a check can tell when the app still holds an older one.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const PARTS = [
  'assets',
  'js',
  'vendor',
  'build.mjs',
  'game.css',
  'index.html',
  'package-lock.json',
  'source-mark.mjs',
];

export function sourceMark(folder) {
  const hash = createHash('sha256');
  const add = path => {
    const inside = readdirSync(join(folder, path), { withFileTypes: true })
      .filter(f => !f.name.startsWith('.'))
      .sort((a, b) => (a.name < b.name ? -1 : 1));
    for (const f of inside)
      f.isDirectory()
        ? add(`${path}/${f.name}`)
        : hash.update(`${path}/${f.name}\n`).update(readFileSync(join(folder, path, f.name)));
  };
  for (const part of PARTS)
    part.includes('.') ? hash.update(part + '\n').update(readFileSync(join(folder, part))) : add(part);
  return hash.digest('hex').slice(0, 16);
}
