// Asks OpenAI to review the Arabic words against the English (docs/words-review.md). Manual only: not in CI, not in `npm run check`.
// Run: node --env-file=../backend/.env scripts/review-words.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import rules from './words-review-rules.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));

const apiKey = process.env.OPENAI_API_KEY;
if (!apiKey) {
  console.error(
    'OPENAI_API_KEY is missing. Run: node --env-file=../backend/.env scripts/review-words.mjs',
  );
  process.exit(1);
}
const model = process.env.OPENAI_TRANSLATION_MODEL || rules.DEFAULT_MODEL;

const english = read('src/messages/en.json');
const arabic = read('src/messages/ar.json');
const localProblems = rules.localChecks(english, arabic);
const pairs = rules.pairsOf(english, arabic);
const batches = rules.toBatches(pairs);

const results = [];
try {
  for (const [index, batch] of batches.entries()) {
    results.push(...(await rules.reviewBatch(batch, { apiKey, model })));
    console.log(`Batch ${index + 1} of ${batches.length} done.`);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : 'The review failed.');
  process.exit(1);
}

const dir = join(root, '.words-review');
mkdirSync(dir, { recursive: true });
const file = join(dir, 'report.md');
writeFileSync(file, rules.buildReport({ pairs, results, localProblems, model }));

const { ok, suggest, wrong, local } = rules.summarize(results, localProblems);
console.log(
  `Checked ${pairs.length}: ok ${ok}, suggest ${suggest}, wrong ${wrong}, local problems ${local}.`,
);
console.log(`Report: ${file}`);
