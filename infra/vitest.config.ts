import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    include: ['test/**/*.spec.ts'],
    // Building a CDK app in memory takes a moment on a slow computer.
    testTimeout: 30_000,
  },
});
