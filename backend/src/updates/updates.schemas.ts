import { z } from 'zod';

// R6: trimmed, not empty, at most 500 characters, the same as the app and the database.
export const createCommentSchema = z.object({
  body: z.string().trim().min(1).max(500),
});
export type CreateComment = z.infer<typeof createCommentSchema>;
