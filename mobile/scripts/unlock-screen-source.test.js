const { readFileSync } = require('node:fs');
const { join } = require('node:path');

// Jest cannot open the unlock screen, so this guards decision 0109: only the button asks for Face ID.
describe('UnlockScreen source', () => {
  const source = readFileSync(join(__dirname, '../src/features/launch/unlock-screen.tsx'), 'utf8');

  it('has no effect that asks for Face ID by itself', () => {
    expect(source).not.toMatch(/useEffect/);
  });

  it('asks for Face ID from the button', () => {
    expect(source).toMatch(/onPress=\{\(\) => void unlock\(\)\}/);
  });

  it('still shows the button when there is no win to put behind it', () => {
    expect(source).toMatch(/<UnlockLayout \/>/);
  });
});
