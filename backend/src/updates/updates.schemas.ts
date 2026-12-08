import { z } from 'zod';
import { limitSchema } from '../common/paging.js';

// Ids are UUIDv7, which follow time, so the last id seen is the place to continue from.
export const pageAfterIdSchema = z.object({
  limit: limitSchema,
  after: z.uuid().optional(),
});
export type PageAfterId = z.infer<typeof pageAfterIdSchema>;

// R6: trimmed, not empty, at most 500 characters, the same as the app and the database.
export const createCommentSchema = z.object({
  body: z.string().trim().min(1).max(500),
});
export type CreateComment = z.infer<typeof createCommentSchema>;
