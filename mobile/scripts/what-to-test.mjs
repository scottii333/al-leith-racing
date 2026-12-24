// Says which tests are still good and which must be done again (docs/testing.md, "Before you test").
// Not in package.json: a new script there would cut installed apps off from updates.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import rules from './what-to-test-rules.js';

const mobile = join(dirname(fileURLToPath(import.meta.url)), '..');
const logFile = join(mobile, '.maestro/test-log.json');
const log = JSON.parse(readFileSync(logFile, 'utf8'));

const HOW = `Use it from mobile/:
  node scripts/what-to-test.mjs                                   what is still good, what to test again
  node scripts/what-to-test.mjs --since <commit or branch>        which tests this branch touches
  node scripts/what-to-test.mjs --record <test> <phone> pass|fail [note]
  node scripts/what-to-test.mjs --write                           write docs/test-status.md again
Phones: ${Object.keys(rules.PHONES).join(', ')}`;

function stop(message) {
  console.error(message);
  process.exit(1);
}

function gitLines(...args) {
  const options = {
    cwd: join(mobile, '..'),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  };
  return execFileSync('git', args, { ...options, maxBuffer: 2 ** 28 })
    .split('\n')
    .filter(Boolean);
}

/** Changed files up to the files as they are now, or nothing when git does not know the version. */
function changedFiles(...from) {
  // Empty lines and lines that start with # (comments in a screen test) are not a change.
  const real = '-G^[[:space:]]*[^#[:space:]]';
  try {
    return gitLines('diff', '--name-only', '--no-renames', '--text', real, ...from, '--');
  } catch {
    return undefined;
  }
}

const seen = new Map();
const git = {
  changedSince(commit) {
    if (!seen.has(commit)) seen.set(commit, changedFiles(commit));
    return seen.get(commit);
  },
  contentOf(places) {
    const files = gitLines('ls-tree', '-r', 'HEAD').filter(
      (line) => rules.touched([line.split('\t')[1]], places).length > 0,
    );
    return createHash('sha256').update(files.join('\n')).digest('hex').slice(0, 12);
  },
};

function printRows(title, rows) {
  if (rows.length === 0) return;
  console.log(`\n${title} (${rows.length})`);
  for (const { key, phones, why } of rows) {
    console.log(`  ${key.padEnd(27)} ${phones.join(', ').padEnd(22)} ${why}`.trimEnd());
  }
}

function printShared(files) {
  if (files.length === 0) return;
  const more = files.length > 3 ? ` (+${files.length - 3} more)` : '';
  const names = files.slice(0, 3).join(', ');
  console.log(`\nShared parts changed: run the full round before a release. ${names}${more}`);
}

function printState() {
  const { rows, shared } = rules.report(log, git);
  const of = (state) => rows.filter((row) => row.state === state);
  printRows('Still good', of('good'));
  printRows('Test again', of('again'));
  printRows('Never tested', of('never'));
  printShared(shared);
}

function printSince(from) {
  const files = from && changedFiles('--merge-base', from);
  if (!files) stop(from ? `Git does not know "${from}".` : HOW);
  const { rows, shared } = rules.touchedBy(log, files);
  if (rows.length === 0) console.log('This branch touches nothing that a test covers.');
  printRows('This branch touches', rows);
  printShared(shared);
}

function writePage() {
  writeFileSync(join(mobile, 'docs/test-status.md'), rules.page(log));
}

function record(key, phone, result, ...words) {
  const test = log.tests[key];
  if (!test) stop(`No test "${key}". The tests: ${Object.keys(log.tests).join(', ')}`);
  if (!rules.PHONES[phone] || !['pass', 'fail'].includes(result)) stop(HOW);
  const places = rules.coversOf(key, test);
  const now = [
    ...gitLines('diff', '--name-only', '--no-renames', 'HEAD'),
    ...gitLines('ls-files', '--others', '--exclude-standard'),
  ];
  const open = rules.touched(now, places);
  if (open.length > 0)
    stop(`Commit these first, so the tested version is known: ${open.join(', ')}`);

  const [commit] = gitLines('rev-parse', '--short=8', 'HEAD');
  const entry = { date: new Date().toLocaleDateString('en-CA'), commit };
  entry.content = git.contentOf(places);
  if (words.length > 0) entry.note = words.join(' ');
  test.results[phone] = rules.withResult(test.results[phone], result === 'pass', entry);
  writeFileSync(logFile, `${JSON.stringify(log, null, 2)}\n`);
  writePage();
  console.log(`Written: ${key}, ${rules.PHONES[phone]}, ${result}. Commit the log and the page.`);
}

const [use, ...rest] = process.argv.slice(2);
if (use === undefined) printState();
else if (use === '--since') printSince(rest[0]);
else if (use === '--record') record(...rest);
else if (use === '--write') writePage();
else stop(HOW);
