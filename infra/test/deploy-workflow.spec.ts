import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deployNames } from '../lib/config/deploy-names.js';
import { ENVIRONMENT_SETTINGS } from '../lib/config/environments.js';

const WORKFLOW = readFileSync(
  new URL('../../.github/workflows/deploy-backend.yml', import.meta.url),
  'utf8',
).split('\n');

const NAMES_STEP = 'Set the names of this place';
const COPY_STEP = 'Copy the database before the migration (production only)';
const DELETE_STEP = 'Delete old database copies (production only)';

const lineOfStep = (name: string) => {
  const at = WORKFLOW.findIndex((line) => line.trim() === `- name: ${name}`);
  if (at === -1)
    throw new Error(`The deploy workflow has no step called ${name}`);
  return at;
};

// One step's settings and script, cut out of the workflow, so the tests run what GitHub runs.
function step(name: string) {
  const from = lineOfStep(name);
  const run = WORKFLOW.findIndex(
    (line, i) => i > from && line.trim() === 'run: |',
  );
  const script: string[] = [];
  for (const line of WORKFLOW.slice(run + 1)) {
    if (line.trim() !== '' && !line.startsWith(' '.repeat(10))) break;
    script.push(line.slice(10));
  }
  return {
    settings: WORKFLOW.slice(from, run).join('\n'),
    script: script.join('\n'),
  };
}

// A made-up "aws" that notes each call and answers from a file. The script gets a PATH without the real one and no credentials, so a test can never reach AWS.
const FAKE_AWS = `
aws() {
  echo "$*" >> "$CALLS"
  if [ -n "$FAIL" ] && [[ "$*" == *"$FAIL"* ]]; then return 254; fi
  if [ "$2" = "describe-db-snapshots" ]; then cat "$ANSWER"; fi
}
`;

let folder: string;
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'alr-deploy-'));
});
afterEach(() => {
  rmSync(folder, { recursive: true, force: true });
});

const file = (name: string) => join(folder, name);
const readLines = (name: string) =>
  readFileSync(file(name), 'utf8').split('\n').filter(Boolean);

function run(script: string, values: Record<string, string>) {
  for (const name of ['calls', 'summary', 'env']) writeFileSync(file(name), '');
  // The same shell options as a GitHub "run" step: stop at the first failed command.
  const result = spawnSync('/bin/bash', ['-e', '-c', FAKE_AWS + script], {
    encoding: 'utf8',
    env: {
      PATH: '/usr/bin:/bin',
      HOME: folder,
      CALLS: file('calls'),
      ANSWER: file('answer'),
      FAIL: '',
      GITHUB_ENV: file('env'),
      GITHUB_STEP_SUMMARY: file('summary'),
      ...values,
    },
  });
  return {
    status: result.status,
    output: result.stdout + result.stderr,
    calls: readLines('calls'),
    summary: readLines('summary'),
  };
}

// The names the workflow itself gives a production run.
function productionNames() {
  run(step(NAMES_STEP).script, { PLACE: 'production' });
  return Object.fromEntries(
    readLines('env').map((line) => line.split('=') as [string, string]),
  );
}

const keepDays = () => /KEEP_DAYS: (\d+)/.exec(step(DELETE_STEP).settings)![1]!;

// A copy as AWS describes it, made this many days ago.
function copy(id: string, daysAgo: number, status = 'available') {
  const made = new Date(Date.now() - daysAgo * 86_400_000);
  return {
    DBSnapshotIdentifier: id,
    Status: status,
    // A copy that is still being made has no time yet.
    ...(status === 'creating'
      ? {}
      : {
          SnapshotCreateTime: made.toISOString().replace('Z', '000+00:00'),
        }),
  };
}

const OLD_A = 'alr-production-predeploy-aaaaaaaaaaaa-old';
const OLD_B = 'alr-production-predeploy-bbbbbbbbbbbb-older';

function deleteOldCopies(fail = '') {
  const values = productionNames();
  writeFileSync(
    file('answer'),
    JSON.stringify({
      DBSnapshots: [
        copy(OLD_A, 15),
        copy(OLD_B, 200),
        copy('alr-production-predeploy-cccccccccccc-recent', 13),
        copy('alr-production-predeploy-dddddddddddd-today', 0),
        copy('alr-production-predeploy-eeeeeeeeeeee-busy', 0, 'creating'),
        copy('alr-production-manual-20260101-0900', 200),
        copy('alr-preview-predeploy-ffffffffffff-old', 200),
      ],
    }),
  );
  return run(step(DELETE_STEP).script, {
    ...values,
    PLACE: 'production',
    KEEP_DAYS: keepDays(),
    FAIL: fail,
  });
}

const deleted = (calls: string[]) =>
  calls
    .filter((call) => call.startsWith('rds delete-db-snapshot'))
    .map((call) => call.split(' ').at(-1));

describe('the deploy workflow: database copies', () => {
  it('names its copies with the prefix the deploy role is limited to', () => {
    const names = deployNames({ name: 'production' });
    const values = productionNames();

    expect(values.DATABASE).toBe(names.database);
    expect(values.SNAPSHOT_PREFIX).toBe(names.snapshotPrefix);

    const made = run(step(COPY_STEP).script, {
      ...values,
      IMAGE_TAG: '0123456789abcdef0123456789abcdef01234567',
    });
    expect(made.status).toBe(0);
    expect(made.calls[0]).toMatch(
      /^rds create-db-snapshot --db-instance-identifier alr-production-database --db-snapshot-identifier alr-production-predeploy-0123456789ab-\d{14}$/,
    );
  });

  it('deletes old copies in production only, after the new copy is made', () => {
    // The whole line, because anything added to the condition could run the delete outside production or after a failed copy.
    expect(step(DELETE_STEP).settings).toMatch(
      /^\s*if: env\.PLACE == 'production'$/m,
    );
    expect(lineOfStep(DELETE_STEP)).toBeGreaterThan(lineOfStep(COPY_STEP));
  });

  it('keeps a copy as many days as the automatic backups are kept', () => {
    expect(Number(keepDays())).toBe(
      ENVIRONMENT_SETTINGS.production.databaseBackupDays,
    );
  });

  it('deletes only its own copies that are older than that', () => {
    const result = deleteOldCopies();

    expect(result.status).toBe(0);
    expect(result.calls[0]).toBe(
      'rds describe-db-snapshots --db-instance-identifier alr-production-database --snapshot-type manual --output json',
    );
    expect(deleted(result.calls)).toEqual([OLD_A, OLD_B]);
    expect(result.summary).toEqual([
      `Old database copy deleted: ${OLD_A}`,
      `Old database copy deleted: ${OLD_B}`,
    ]);
    expect(result.output).not.toContain('::warning::');
  });

  it('only warns when the list cannot be read, so the release goes on', () => {
    const result = deleteOldCopies('describe-db-snapshots');

    expect(result.status).toBe(0);
    expect(deleted(result.calls)).toEqual([]);
    expect(result.output).toContain('::warning::');
  });

  it('warns about a copy it could not delete and still deletes the others', () => {
    const result = deleteOldCopies(OLD_A);

    expect(result.status).toBe(0);
    expect(deleted(result.calls)).toEqual([OLD_A, OLD_B]);
    expect(result.summary).toEqual([`Old database copy deleted: ${OLD_B}`]);
    expect(result.output).toContain('::warning::');
  });
});
