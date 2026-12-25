const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const { colors } = require('../src/constants/tokens.json');

const RES = join(__dirname, '../modules/recents-cover/android/src/main/res');

// Android paints the empty recent-apps page itself and cannot read the app's own colours.
it.each([
  ['light', 'values'],
  ['dark', 'values-night'],
])('gives the empty recent-apps page the %s background of the app', (scheme, folder) => {
  const xml = readFileSync(join(RES, folder, 'colors.xml'), 'utf8');
  const [, colour] = /name="recents_cover_background">(#\w{6})</.exec(xml);
  expect(colour).toBe(colors[scheme].background);
});
