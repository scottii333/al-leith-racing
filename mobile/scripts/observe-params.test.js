const { readdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');

const read = (...path) => readFileSync(join(__dirname, '../src', ...path), 'utf8');
const words = (text, pattern) => [...text.matchAll(pattern)].map((match) => match[1]);

/** Every name a page is opened with: from its file name, such as [key], and from what it reads. */
function pageParams() {
  const pages = readdirSync(join(__dirname, '../src/app'), { recursive: true });
  return pages
    .filter((file) => file.endsWith('.tsx'))
    .flatMap((file) => {
      const used = /useLocalSearchParams<\{([^}]*)\}>/.exec(read('app', file))?.[1] ?? '';
      return [...words(file, /\[(\w+)\]/g), ...words(used, /(\w+)\??:/g)];
    });
}

// A page opened with something new must be added to the list in observe.ts, or it would be sent.
it('keeps everything a page is opened with out of the speed numbers', () => {
  const list = /filteredParams: \[([^\]]*)\]/.exec(read('lib/observe.ts'))[1];
  expect([...new Set(pageParams())].sort()).toEqual(words(list, /'(\w+)'/g).sort());
});
