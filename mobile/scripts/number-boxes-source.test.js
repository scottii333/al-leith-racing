const { readdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');

const SRC = join(__dirname, '../src');
// A digit filter of its own drops Arabic digits before they are read, as the distance of a race did.
const OWN_FILTER = /replace\(\/(\[\^0-9\]|\[\^\\d\]|\\D)/;

describe('number boxes', () => {
  it('drop other marks only through onlyDigits, so no Arabic digit is lost', () => {
    const files = readdirSync(SRC, { recursive: true }).filter(
      (name) => /\.tsx?$/.test(name) && !name.includes('.test.'),
    );
    const own = files.filter((name) => OWN_FILTER.test(readFileSync(join(SRC, name), 'utf8')));
    // Finding the helper itself shows that the files were really read.
    expect(own).toEqual([join('lib', 'ascii-digits.ts')]);
  });
});
