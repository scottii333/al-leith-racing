const { readFileSync } = require('node:fs');
const { join } = require('node:path');

// Jest cannot draw an iPhone text box, so this guards the cause found in issue 571.
describe('TextField source', () => {
  const source = readFileSync(join(__dirname, '../src/components/ui/text-field.tsx'), 'utf8');

  it('never sets a text alignment or writing direction on the typing box', () => {
    expect(source).not.toMatch(/textAlign|writingDirection/);
  });

  it('holds a one-sided box with the layout direction instead', () => {
    expect(source).toMatch(/style=\{\{ direction \}\}/);
  });
});
