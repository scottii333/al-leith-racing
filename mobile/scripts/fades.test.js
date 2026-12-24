const { readdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');

const { theme } = require('../tailwind.config');

// A fade the settings do not know is dropped without a word, so a button would not answer a press.
it('uses only the fades named in tailwind.config.js', () => {
  const src = join(__dirname, '../src');
  const files = readdirSync(src, { recursive: true }).filter((file) => file.endsWith('.tsx'));
  const unknown = files.flatMap((file) =>
    [...readFileSync(join(src, file), 'utf8').matchAll(/\bopacity-(\d+)\b/g)]
      .filter(([, step]) => !(step in theme.opacity))
      .map(([name]) => `${file}: ${name}`),
  );

  expect(unknown).toEqual([]);
});
