import { z } from 'zod';
import { limitSchema, pageAfterIdSchema } from '../common/paging.js';
import {
  CONTENT_TYPES,
  DESCRIPTION_MAX,
  FEELINGS,
  isMediaKey,
  MEDIA_MAX,
  MEDIA_TYPES,
} from './media-rules.js';

// R6: trimmed, not empty, at most 500 characters, the same as the app and the database.
const commentBodySchema = z.string().trim().min(1).max(500);

// A reply names the top-level comment it answers (decision 0086); no parentId means a top-level comment.
export const createCommentSchema = z.object({
  body: commentBodySchema,
  parentId: z.uuid().optional(),
});
export type CreateComment = z.infer<typeof createCommentSchema>;

// Editing keeps the same words rules as writing; a comment never moves to another parent.
export const editCommentSchema = z.object({ body: commentBodySchema });
export type EditComment = z.infer<typeof editCommentSchema>;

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

// A trainer asks for a link to upload one file; the type and size are checked here and again by S3 and when posting.
export const uploadRequestSchema = z
  .object({
    contentType: z.enum(CONTENT_TYPES),
    bytes: z.number().int().min(1),
  })
  .refine(
    ({ contentType, bytes }) => bytes <= MEDIA_TYPES[contentType].maxBytes,
    {
      path: ['bytes'],
      message: 'The file is too large',
    },
  );
export type UploadRequest = z.infer<typeof uploadRequestSchema>;

// Words are optional: an empty box is the same as no words, so the database never holds an empty string.
const optionalWords = z
  .string()
  .trim()
  .max(DESCRIPTION_MAX)
  .transform((words) => words || undefined)
  .optional();

// Posting an update (decision 0085): one to five files already uploaded, with optional words, feeling and horse.
export const createUpdateSchema = z.object({
  description: optionalWords,
  feeling: z.enum(FEELINGS).optional(),
  horseId: z.uuid().optional(),
  media: z
    .array(
      z.object({
        key: z.string().refine(isMediaKey),
        seconds: z.number().int().min(1).max(86_400).optional(),
      }),
    )
    .min(1)
    .max(MEDIA_MAX),
});
export type CreateUpdate = z.infer<typeof createUpdateSchema>;

// Editing sends the whole record, as races do: what is left out is cleared. Each file is a kept one (by id) or a new one (by key).
export const editUpdateSchema = z.object({
  horseId: z.uuid().nullable(),
  feeling: z.enum(FEELINGS).nullable(),
  description: z
    .string()
    .trim()
    .max(DESCRIPTION_MAX)
    .nullable()
    .transform((words) => words || null),
  media: z
    .array(
      z.union([
        z.strictObject({ id: z.uuid() }),
        z.strictObject({
          key: z.string().refine(isMediaKey),
          seconds: z.number().int().min(1).max(86_400).optional(),
        }),
      ]),
    )
    .min(1)
    .max(MEDIA_MAX),
});
export type EditUpdate = z.infer<typeof editUpdateSchema>;
