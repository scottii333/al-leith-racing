// Fails when a word in src/messages breaks the rules in docs/conventions.md rule 9 (decision 0065).
// Words in words-to-shorten.json were written before the rule; they may only get shorter until they are fixed.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import rules from './word-rules.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));
const LIST = 'scripts/words-to-shorten.json';

const list = read(LIST);
const problems = rules.findProblems(read('src/messages/en.json'), read('src/messages/ar.json'));
const { fresh, done } = rules.compareToList(problems, list);

if (fresh.length > 0) {
  console.error('Words that break the rules (docs/conventions.md, rule 9):');
  for (const { key, problem } of fresh) console.error(`  ${key}  ${problem}`);
  console.error('Shorten them, say each thing once, and share one key for the same words.');
}
if (done.length > 0) {
  console.error(`Within the rules now, or no longer in the app, so remove them from ${LIST}:`);
  for (const key of done) console.error(`  ${key}`);
}
if (fresh.length > 0 || done.length > 0) process.exit(1);
console.log(
  `Words are short and said once (${Object.keys(list).length} older ones still to shorten, in ${LIST}).`,
);
