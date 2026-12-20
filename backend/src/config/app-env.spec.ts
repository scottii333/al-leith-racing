import { sampleClipsPlay } from './app-env.js';

describe('sampleClipsPlay', () => {
  it.each([
    ['development', 'development', true],
    ['production', 'preview', true],
    ['production', 'production', false],
    ['development', undefined, true],
    ['test', undefined, true],
    // A deployed server that never named its place is treated as live.
    ['production', undefined, false],
  ] as const)(
    'NODE_ENV=%s APP_ENV=%s gives %s',
    (nodeEnv, appEnv, expected) => {
      expect(sampleClipsPlay(nodeEnv, appEnv)).toBe(expected);
    },
  );
});
