// Fails when the game in game/ was changed but not packed again, because the app would ship the older one.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { sourceMark } from '../../game/source-mark.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const packed = readFileSync(join(root, 'src/assets/game/race-game.html'), 'utf8').slice(0, 4000);
const mark = packed.match(/name="game-source" content="(\w+)"/)?.[1];

if (mark !== sourceMark(join(root, '../game'))) {
  console.error('The game was changed after it was packed. Run "npm run build" in game/.');
  process.exit(1);
}
console.log('The app holds the newest game.');
