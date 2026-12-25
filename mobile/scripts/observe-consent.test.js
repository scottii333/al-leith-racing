const { readdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const { expo } = require('../app.json');

const source = join(__dirname, '../src');

// Apple wants a yes before usage or crash data is collected, so every build must start with it off (decision 0055).
it('builds the app with EAS Observe collecting nothing', () => {
  expect(expo.plugins).toContainEqual(['expo-observe', { consent: 'not-granted' }]);
});

// Only a question the person answers may switch it on, and the app has none yet.
it('never switches EAS Observe on from the code', () => {
  const files = readdirSync(source, { recursive: true }).filter((file) => /\.tsx?$/.test(file));
  const granting = files.filter((file) =>
    readFileSync(join(source, file), 'utf8').includes('setConsent'),
  );
  expect(granting).toEqual([]);
});
