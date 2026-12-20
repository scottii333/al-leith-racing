/**
 * Refreshes the bundled copy of the public content (src/lib/content/snapshot.json) from the
 * answer of `GET /content` of a running API. Run from mobile/ before a release:
 * `npm run content:snapshot -- http://localhost:3000` (the address of the development API).
 * Photo links are left out because they expire after an hour; the photos that ship in the app
 * are listed by hand in seed-photos.ts. Docs: docs/data-flow.md, "Public content".
 */
import { writeFileSync } from 'node:fs';
import path from 'node:path';

import prettier from 'prettier';

const OUT = path.join(process.cwd(), 'src/lib/content/snapshot.json');
const base = process.argv[2] ?? process.env.ALR_API_URL;

if (!base) {
  console.error('Give the API address: npm run content:snapshot -- http://localhost:3000');
  process.exit(1);
}

const answer = await fetch(new URL('/content', base));
if (!answer.ok) {
  console.error(`The API answered ${answer.status} for GET /content: nothing was written.`);
  process.exit(1);
}

const content = await answer.json();
const withoutLinks = (row, names) =>
  Object.fromEntries(
    Object.entries(row).map(([key, value]) => [key, names.includes(key) ? null : value]),
  );

content.trainers = content.trainers.map((trainer) => withoutLinks(trainer, ['photoUrl']));
content.wins = content.wins.map((win) => withoutLinks(win, ['photoUrl', 'newsPhotoUrl']));

const config = (await prettier.resolveConfig(OUT)) ?? {};
writeFileSync(OUT, await prettier.format(JSON.stringify(content), { ...config, filepath: OUT }));
console.log(
  `Wrote the snapshot: ${content.trainers.length} trainers, ${content.horses.length} horses, ${content.wins.length} wins. Run npm test: it checks the file with the app's reader.`,
);
