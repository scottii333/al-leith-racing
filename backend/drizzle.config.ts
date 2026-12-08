import { defineConfig } from 'drizzle-kit';

// Drizzle Kit reads .env by itself, so this file works without Nest running.
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/database/schema/index.ts',
  out: './drizzle',
  dbCredentials: { url: process.env.DATABASE_URL ?? '' },
  verbose: true,
});
