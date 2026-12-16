import { z } from 'zod';
import { limitSchema, pageAfterIdSchema } from '../common/paging.js';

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

// "Liked by" continues after "<time>_<account id>" of the last person shown, newest first.
// Time to the millisecond, the same as the answer, so a like taken back between pages skips no one.
export const likersPageSchema = z.object({
  limit: limitSchema,
  after: z
    .string()
    .transform((value) => value.split('_'))
    .pipe(z.tuple([z.iso.datetime({ precision: 3 }), z.uuid()]))
    .transform(([at, id]) => ({ at, id }))
    .optional(),
});
export type LikersPage = z.infer<typeof likersPageSchema>;

export const writeLikesCursor = (likedAt: Date, id: string) =>
  `${likedAt.toISOString()}_${id}`;
