import { pgSchema } from 'drizzle-orm/pg-core';

// The app's people and everything they do, kept apart from the public content (decision 0063).
export const app = pgSchema('app');
