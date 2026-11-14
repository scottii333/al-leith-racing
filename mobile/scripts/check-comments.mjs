// Fails when a code comment in src/ has more than 2 sentences (docs/conventions.md rule 2).
// Run with `npm run comments:check`; it is part of `npm run check` (decision 0041).
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import rules from './comment-rules.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const CODE = /\.(ts|tsx)$/;

function listCode(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return listCode(path);
    return CODE.test(entry.name) ? [path] : [];
  });
}

const problems = listCode(join(root, 'src')).flatMap((file) =>
  rules
    .longComments(readFileSync(file, 'utf8'))
    .map(
      ({ line, sentences }) =>
        `${relative(root, file)}:${line}  ${sentences} sentences (at most ${rules.MAX_SENTENCES})`,
    ),
);

if (problems.length > 0) {
  console.error(`Comments longer than ${rules.MAX_SENTENCES} sentences:\n${problems.join('\n')}`);
  console.error('Shorten them, or move the explanation to the matching doc in docs/.');
  process.exit(1);
}
console.log('Comments are all 2 sentences or fewer.');
