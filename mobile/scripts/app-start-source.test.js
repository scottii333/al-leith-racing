const { readFileSync } = require('node:fs');
const { join } = require('node:path');

// Jest cannot draw the app's first layout, so its source is read: without this line the clean-up never runs.
describe('the first layout', () => {
  const source = readFileSync(join(__dirname, '../src/app/_layout.tsx'), 'utf8');

  it('removes what a member left on the phone once nobody is signed in', () => {
    expect(source).toMatch(/^ {2}useForgetMember\(ready\);$/m);
  });
});
