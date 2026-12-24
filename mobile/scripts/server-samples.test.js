const { readdirSync, readFileSync } = require('node:fs');
const path = require('node:path');

const SOURCE = path.join(__dirname, '../src');
const SAMPLES = path.join(__dirname, '../../backend/samples');

const files = (folder, ending) =>
  readdirSync(folder, { recursive: true }).filter((name) => name.endsWith(ending));

/** Each file of answers our server's tests save is worth nothing until a test of the app reads it (decision 0120). */
describe("our server's samples", () => {
  const tests = files(SOURCE, '.test.ts').map((name) =>
    readFileSync(path.join(SOURCE, name), 'utf8'),
  );

  it.each(files(SAMPLES, '.json'))('%s is read by a test of the app', (sample) => {
    expect(tests.some((source) => source.includes(`backend/samples/${sample}'`))).toBe(true);
  });
});
