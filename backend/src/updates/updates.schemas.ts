import { z } from 'zod';
import { pageAfterIdSchema } from '../common/paging.js';

// R6: trimmed, not empty, at most 500 characters, the same as the app and the database.
export const createCommentSchema = z.object({
  body: z.string().trim().min(1).max(500),
});
export type CreateComment = z.infer<typeof createCommentSchema>;

// Editing keeps the same rules as writing, so an edited comment is never longer or emptier.
export const editCommentSchema = createCommentSchema;
export type EditComment = CreateComment;

// A trainer's profile shows only that trainer's updates; the id is their account's, not a Team page id.
export const feedSchema = pageAfterIdSchema.extend({
  trainerId: z.uuid().optional(),
});
export type Feed = z.infer<typeof feedSchema>;
