import { cleanUpEnvSchema } from './cleanup-env.js';

describe('cleanUpEnvSchema', () => {
  it('refuses to start without a bucket', () => {
    expect(cleanUpEnvSchema.safeParse({}).success).toBe(false);
    expect(
      cleanUpEnvSchema.safeParse({ MEDIA_BUCKET: 'alr-test-media' }).success,
    ).toBe(true);
  });

  it.each([
    [undefined, false],
    ['false', false],
    ['true', true],
  ])('deletes only when told to: CLEAN_UP_DELETES=%s gives %s', (set, on) => {
    expect(
      cleanUpEnvSchema.parse({
        MEDIA_BUCKET: 'alr-test-media',
        CLEAN_UP_DELETES: set,
      }).CLEAN_UP_DELETES,
    ).toBe(on);
  });

  it('refuses a word it does not know instead of guessing', () => {
    expect(
      cleanUpEnvSchema.safeParse({
        MEDIA_BUCKET: 'alr-test-media',
        CLEAN_UP_DELETES: 'maybe',
      }).success,
    ).toBe(false);
  });
});
