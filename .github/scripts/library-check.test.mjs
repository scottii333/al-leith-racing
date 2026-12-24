import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compare, seriousHoles } from './library-check.mjs';

const link = (id) => `https://github.com/advisories/${id}`;
const hole = (name, id, severity) => ({ name, url: link(id), severity });
const answer = (vulnerabilities) => JSON.stringify({ auditReportVersion: 2, vulnerabilities });

test('lists each high and critical hole once, and leaves the smaller ones out', () => {
  const list = seriousHoles(
    answer({
      parser: {
        via: [hole('parser', 'GHSA-high', 'high'), hole('parser', 'GHSA-low', 'moderate')],
      },
      shell: {
        via: [hole('shell', 'GHSA-critical', 'critical'), hole('parser', 'GHSA-high', 'high')],
      },
      // npm names the library that pulls the hole in with only its name.
      tool: { via: ['parser'] },
    }),
  );
  assert.deepEqual(list, [`parser ${link('GHSA-high')}`, `shell ${link('GHSA-critical')}`]);
});

test('an answer without a list of holes stops the check instead of counting as clean', () => {
  assert.throws(() => seriousHoles('{"message":"request failed","error":{}}'), /request failed/);
  assert.throws(() => seriousHoles(''));
});

test('only a hole that main does not have counts against the change', () => {
  const old = `parser ${link('GHSA-old')}`;
  const fresh = `parser ${link('GHSA-new')}`;
  assert.deepEqual(compare([old], [old, fresh], {}), { brought: [fresh], known: [old] });
  assert.deepEqual(compare([old], [], {}), { brought: [], known: [] });
});

test('a hole accepted by its number is still shown, but does not count', () => {
  const fresh = `parser ${link('GHSA-new')}`;
  assert.deepEqual(compare([], [fresh], { 'GHSA-new': 'why' }), { brought: [], known: [fresh] });
});
