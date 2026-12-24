const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const log = require('../.maestro/test-log.json');
const rules = require('./what-to-test-rules');

const HORSES = 'mobile/src/features/horses';

/** A log with one screen test on one phone, and a git that answers with these changed files. */
function reportOf(result, changed, content) {
  const horses = {
    name: 'Horses',
    kind: 'screen test',
    covers: [HORSES],
    results: { android: result },
  };
  const git = { changedSince: () => changed, contentOf: () => content };
  return rules.report({ shared: ['mobile/package.json'], tests: { horses } }, git);
}

const passed = { pass: { date: '2026-12-20', commit: 'aaaa1111' } };

describe('what to test again', () => {
  it('keeps a test good while nothing it covers changed', () => {
    const { rows } = reportOf(passed, ['mobile/src/features/races/race-card.tsx']);
    expect(rows).toEqual([{ key: 'horses', phones: ['android'], state: 'good', why: '' }]);
  });

  it('asks for a test again, and names at most 3 files', () => {
    const files = ['a', 'b', 'c', 'd', 'e'].map((name) => `${HORSES}/${name}.tsx`);
    const [row] = reportOf(passed, files).rows;
    expect(row.state).toBe('again');
    expect(row.why).toBe(
      'features/horses/a.tsx, features/horses/b.tsx, features/horses/c.tsx (+2 more)',
    );
  });

  it('asks for a screen test again when its own steps changed', () => {
    expect(reportOf(passed, ['mobile/.maestro/horses.yaml']).rows[0].state).toBe('again');
  });

  it('does not count docs and logic tests', () => {
    const files = [`${HORSES}/notes.md`, `${HORSES}/horse-list.test.ts`, `${HORSES}/a.spec.ts`];
    expect(reportOf(passed, files).rows[0].state).toBe('good');
  });

  it('says never when there is no result, and again after a fail', () => {
    expect(reportOf({}, []).rows[0].state).toBe('never');
    const failed = { ...passed, fail: { date: '2026-12-21', commit: 'bbbb2222' } };
    expect(reportOf(failed, []).rows[0]).toMatchObject({
      state: 'again',
      why: 'failed on 2026-12-21',
    });
  });

  it('asks again when git does not know the tested version', () => {
    expect(reportOf(passed, undefined, 'x1').rows[0]).toMatchObject({
      state: 'again',
      why: 'the tested version is unknown',
    });
  });

  it('knows a squash merged version again by its content', () => {
    const onBranch = { pass: { ...passed.pass, content: 'x1' } };
    expect(reportOf(onBranch, undefined, 'x1').rows[0].state).toBe('good');
    expect(reportOf(onBranch, undefined, 'x2').rows[0].state).toBe('again');
  });

  it('names a shared change once and leaves the tests good', () => {
    const { rows, shared } = reportOf(passed, ['mobile/package.json']);
    expect(rows[0].state).toBe('good');
    expect(shared).toEqual(['mobile/package.json']);
  });
});

describe('places', () => {
  it('matches the file itself and everything inside a folder, not a name that only starts the same', () => {
    expect(rules.isIn([HORSES], `${HORSES}/deep/a.ts`)).toBe(true);
    expect(rules.isIn([HORSES], 'mobile/src/features/horses-old/a.ts')).toBe(false);
    expect(
      rules.isIn(['mobile/src/app/(tabs)/_layout.tsx'], 'mobile/src/app/(tabs)/_layout.tsx'),
    ).toBe(true);
  });

  it('lets a * stand for a part of one name only', () => {
    expect(rules.isIn(['mobile/src/lib/*.ts'], 'mobile/src/lib/toast.ts')).toBe(true);
    expect(rules.isIn(['mobile/src/lib/*.ts'], 'mobile/src/lib/api/likes.ts')).toBe(false);
  });
});

describe('a new result', () => {
  const entry = { date: '2026-12-24', commit: 'cccc3333' };

  it('replaces the older pass and clears the fail', () => {
    expect(rules.withResult({ ...passed, fail: entry }, true, entry)).toEqual({ pass: entry });
  });

  it('keeps the last pass next to a new fail', () => {
    expect(rules.withResult(passed, false, entry)).toEqual({ ...passed, fail: entry });
  });
});

describe('the log itself (.maestro/test-log.json)', () => {
  const tests = Object.entries(log.tests);
  const files = execFileSync('git', ['ls-files'], {
    cwd: join(__dirname, '../..'),
    encoding: 'utf8',
  })
    .split('\n')
    .filter(Boolean);
  const places = [...log.shared, ...tests.flatMap(([key, test]) => rules.coversOf(key, test))];

  it('has one entry for every screen test, and no entry without one', () => {
    const flows = files
      .filter((file) => /^mobile\/\.maestro\/.+\.yaml$/.test(file) && !file.includes('/shared/'))
      .map((file) => file.slice('mobile/.maestro/'.length, -'.yaml'.length));
    const entries = tests.filter(([, test]) => test.kind === 'screen test').map(([key]) => key);
    expect(entries.sort()).toEqual(flows.sort());
  });

  it('names only places that exist', () => {
    expect(places.filter((place) => !files.some((file) => rules.isIn([place], file)))).toEqual([]);
  });

  it('gives every file of the app to a test or to the shared parts', () => {
    const app = rules.touched(files, ['mobile/src']).filter((file) => !file.includes('/samples/'));
    expect(app.filter((file) => !rules.isIn(places, file))).toEqual([]);
  });

  it('uses only the known kinds and phones', () => {
    for (const [, test] of tests) {
      expect(rules.KINDS).toContain(test.kind);
      expect(Object.keys(rules.PHONES)).toEqual(expect.arrayContaining(Object.keys(test.results)));
    }
  });

  it('matches the page docs/test-status.md (after an edit by hand: --write)', () => {
    const page = readFileSync(join(__dirname, '../docs/test-status.md'), 'utf8');
    expect(page).toBe(rules.page(log));
  });
});
