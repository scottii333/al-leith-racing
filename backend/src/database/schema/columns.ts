import { sql } from 'drizzle-orm';
import { timestamp, uuid } from 'drizzle-orm/pg-core';

// UUIDv7 ids sort by time, so the index stays tidy, and cannot be guessed from each other (OWASP API1).
export const id = () =>
  uuid('id')
    .primaryKey()
    .default(sql`uuidv7()`);

export const createdAt = () =>
  timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

// Removed rows are hidden first, so a mistake can be undone (database.md, section 8).
export const deletedAt = () => timestamp('deleted_at', { withTimezone: true });
