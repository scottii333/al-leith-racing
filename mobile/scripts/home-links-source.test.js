const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const read = (file) => readFileSync(join(__dirname, '../src/features/home', file), 'utf8');

// Jest cannot draw Home, so its source is read: these links are a visitor's only way to those pages.
describe('the links at the end of Home', () => {
  it('open the privacy policy, the terms and Contact us', () => {
    const opened = [...read('policy-links.tsx').matchAll(/openPage\('(\w+)'\)/g)];
    expect(opened.map((match) => match[1])).toEqual(['privacy', 'terms', 'contact']);
  });

  it('are put on Home', () => {
    expect(read('home-feed.tsx')).toMatch(/<PolicyLinks \/>/);
  });
});
