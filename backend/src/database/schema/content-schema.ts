import { pgSchema } from 'drizzle-orm/pg-core';

// What visitors see and the system admin manages: trainers, public horses, wins, the race calendar (decision 0063).
export const content = pgSchema('content');
