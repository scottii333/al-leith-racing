import { cleanUpEnvSchema } from './cleanup-env.js';

describe('cleanUpEnvSchema', () => {
  it('refuses to start without a bucket', () => {
    expect(cleanUpEnvSchema.safeParse({}).success).toBe(false);
    expect(
      cleanUpEnvSchema.safeParse({ MEDIA_BUCKET: 'alr-test-media' }).success,
    ).toBe(true);
  });
});
