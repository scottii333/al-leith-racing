// Decides which tests are still good and writes the page docs/test-status.md (decision 0124).
// Plain JavaScript with no packages, so Node runs it directly and Jest can test it.

const PHONES = {
  ios26: 'iPhone, iOS 26',
  ios27: 'iPhone, iOS 27',
  android: 'Android',
  real: 'Real phone',
};
const KINDS = ['screen test', 'by hand'];
const IGNORED = /\.md$|\.(test|spec)\.tsx?$/;

/** The places whose change means "test again". A screen test is also touched by its own steps. */
function coversOf(key, test) {
  return test.kind === KINDS[0] ? [`mobile/.maestro/${key}.yaml`, ...test.covers] : test.covers;
}

/** True when a file is one of the places or inside one. A * stands for any part of one name. */
function isIn(places, file) {
  return places.some((place) => {
    const parts = place.split('*').map((part) => part.replace(/[^\w/-]/g, '\\$&'));
    return new RegExp(`^${parts.join('[^/]*')}(/|$)`).test(file);
  });
}

/** The changed files that matter to these places: no docs and no logic tests. */
function touched(files, places) {
  return files.filter((file) => !IGNORED.test(file) && isIn(places, file));
}

/** At most 3 file names, then how many more. */
function shortList(files) {
  const names = files.slice(0, 3).map((file) => file.replace('mobile/src/', ''));
  return names.join(', ') + (files.length > 3 ? ` (+${files.length - 3} more)` : '');
}

/** What the last result on one phone means today. */
function stateOf(places, { pass, fail } = {}, git) {
  if (fail) return { state: 'again', why: `failed on ${fail.date}` };
  if (!pass) return { state: 'never', why: '' };
  const changed = git.changedSince(pass.commit);
  if (changed) {
    const files = touched(changed, places);
    return files.length ? { state: 'again', why: shortList(files) } : { state: 'good', why: '' };
  }
  // A squash merge drops the tested commit, so the same content also counts as the tested version.
  const same = pass.content !== undefined && pass.content === git.contentOf(places);
  return same
    ? { state: 'good', why: '' }
    : { state: 'again', why: 'the tested version is unknown' };
}

/** One row for each test and reason, and the shared files changed since the tests that are still good. */
function report({ shared, tests }, git) {
  const rows = [];
  const sharedFiles = new Set();
  for (const [key, test] of Object.entries(tests)) {
    for (const [phone, result] of Object.entries(test.results)) {
      const found = stateOf(coversOf(key, test), result, git);
      const row = rows.find((r) => r.key === key && r.state === found.state && r.why === found.why);
      if (row) row.phones.push(phone);
      else rows.push({ key, phones: [phone], ...found });
      if (found.state !== 'good') continue;
      const changed = git.changedSince(result.pass.commit) ?? [];
      touched(changed, shared).forEach((file) => sharedFiles.add(file));
    }
  }
  return { rows, shared: [...sharedFiles] };
}

/** The tests a list of changed files touches, and the shared files among them. */
function touchedBy({ shared, tests }, files) {
  const rows = Object.entries(tests).flatMap(([key, test]) => {
    const found = touched(files, coversOf(key, test));
    return found.length ? [{ key, phones: Object.keys(test.results), why: shortList(found) }] : [];
  });
  return { rows, shared: touched(files, shared) };
}

/** Keeps only the last pass and, when it is newer, the last fail. Git keeps the older ones. */
function withResult(old = {}, passed, entry) {
  return passed ? { pass: entry } : { ...old, fail: entry };
}

function cell(result) {
  if (result === undefined) return '-';
  const { pass, fail } = result;
  if (fail) return `**failed ${fail.date}**${pass ? `, passed ${pass.date}` : ''}`;
  return pass ? pass.date : 'never';
}

function notesOf(results) {
  return Object.entries(results)
    .flatMap(([phone, { pass, fail }]) =>
      [fail, pass].filter((entry) => entry?.note).map((entry) => `${PHONES[phone]}: ${entry.note}`),
    )
    .join(' ');
}

function section(title, tests) {
  const columns = Object.keys(PHONES);
  return [
    `## ${title}`,
    '',
    `| What | ${Object.values(PHONES).join(' | ')} | Note |`,
    `|---|${columns.map(() => '---|').join('')}---|`,
    ...tests.map(
      ({ name, results }) =>
        `| ${name} | ${columns.map((phone) => cell(results[phone])).join(' | ')} | ${notesOf(results)} |`,
    ),
    '',
  ];
}

/** The page a project manager reads. */
function page({ tests }) {
  const of = (kind) => Object.values(tests).filter((test) => test.kind === kind);
  return [
    '# What was tested, and when',
    '',
    '> Made by `node scripts/what-to-test.mjs`. Do not edit by hand.',
    '',
    '**In plain words:** each row is one part of the app, and each date is the last day it passed on that kind of phone. "never" means there is no proven result there yet, and "-" means that phone is not needed for it. A later change can make a test needed again: the script says which ones ([testing.md](./testing.md#before-you-test)).',
    '',
    ...section('Screen tests: a tool taps through the app', of(KINDS[0])),
    ...section('Checked by hand: no tool can do these', of(KINDS[1])),
  ].join('\n');
}

module.exports = { PHONES, KINDS, coversOf, isIn, page, report, touched, touchedBy, withResult };
