// In plain words: for each package-lock.json a pull request changes, asks npm which high and critical holes are
// known in it, and turns red when the change brings one that main does not have. Run it: node .github/scripts/library-check.mjs origin/main
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

// A hole we knowingly take in because no fix exists yet: its GHSA number, then why it cannot hurt us and the date.
const accepted = {};

// Returns the high and critical holes in an answer of `npm audit --json`, each as "library link".
export function seriousHoles(answer) {
  const report = JSON.parse(answer);
  // Without this, "npm could not be reached" would look the same as "no holes".
  if (report.auditReportVersion !== 2 || !report.vulnerabilities) {
    throw new Error(`npm gave no list of holes: ${report.message ?? 'unknown answer'}`);
  }
  const holes = Object.values(report.vulnerabilities)
    .flatMap((library) => library.via)
    .filter((hole) => ['high', 'critical'].includes(hole.severity))
    .map((hole) => `${hole.name} ${hole.url}`);
  return [...new Set(holes)].sort();
}

// Splits the holes after the change into the ones it brings and the ones main has or we accepted.
export function compare(before, after, allowed = accepted) {
  const isKnown = (hole) =>
    before.includes(hole) || Object.keys(allowed).some((id) => hole.endsWith(`/${id}`));
  return { brought: after.filter((hole) => !isKnown(hole)), known: after.filter(isKnown) };
}

const git = (...args) =>
  execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

function holesAt(commit, lockFile) {
  // A new project has no list on main yet, and a removed one has none after the change.
  if (git('ls-tree', '--full-tree', '--name-only', commit, '--', lockFile) === '') return [];
  // A folder of its own, so a setting in the project (another registry) cannot change the answer.
  const folder = mkdtempSync(join(tmpdir(), 'library-check-'));
  try {
    for (const name of ['package.json', 'package-lock.json']) {
      writeFileSync(join(folder, name), git('show', `${commit}:${join(dirname(lockFile), name)}`));
    }
    const audit = spawnSync(
      'npm',
      ['audit', '--package-lock-only', '--json', '--registry=https://registry.npmjs.org/'],
      { cwd: folder, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
    );
    return seriousHoles(audit.stdout);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

function main(base) {
  const changed = git('diff', '--name-only', '--no-renames', '-z', base, 'HEAD').split('\0');
  const lockFiles = changed.filter((path) => /(^|\/)package-lock\.json$/.test(path));
  let red = false;
  for (const lockFile of lockFiles) {
    const { brought, known } = compare(holesAt(base, lockFile), holesAt('HEAD', lockFile));
    for (const hole of brought)
      console.log(`::error file=${lockFile}::New high or critical hole: ${hole}`);
    for (const hole of known)
      console.log(`::warning file=${lockFile}::Known hole, already on main or accepted: ${hole}`);
    console.log(`${lockFile}: ${brought.length} new, ${known.length} known`);
    red ||= brought.length > 0;
  }
  if (lockFiles.length === 0) console.log('No package-lock.json changed.');
  if (red) {
    console.log(
      'Choose a version without the hole. What to do when there is none: mobile/docs/maintenance.md.',
    );
    process.exitCode = 1;
  }
}

if (import.meta.main) main(process.argv[2] ?? 'HEAD^1');
