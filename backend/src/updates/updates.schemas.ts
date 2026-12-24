import { z } from 'zod';
import { limitSchema, pageAfterIdSchema } from '../common/paging.js';
import { safeText } from '../common/safe-text.js';
import { CONTENT_TYPES, MEDIA_TYPES } from '../storage/media-types.js';
import {
  DESCRIPTION_MAX,
  FEELINGS,
  isMediaKey,
  MEDIA_MAX,
} from './media-rules.js';

// R6: trimmed, not empty, at most 500 characters, the same as the app and the database.
const commentBodySchema = safeText(500, { multiline: true });

// Made by the phone once per post, so sending the same post again (a retry or a double tap) saves it only once.
const clientIdSchema = z.uuid().optional();

// A reply names the top-level comment it answers (decision 0086); no parentId means a top-level comment.
export const createCommentSchema = z.object({
  body: commentBodySchema,
  parentId: z.uuid().optional(),
  clientId: clientIdSchema,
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

// "Liked by" and "Seen by" continue after "<time>_<account id>" of the last person shown, newest first.
// Time to the millisecond, the same as the answer, so a like taken back between pages skips no one.
const timeCursorSchema = z
  .string()
  .transform((value) => value.split('_'))
  .pipe(z.tuple([z.iso.datetime({ precision: 3 }), z.uuid()]))
  .transform(([at, id]) => ({ at, id }))
  .optional();

export const likersPageSchema = z.object({
  limit: limitSchema,
  after: timeCursorSchema,
});
export type LikersPage = z.infer<typeof likersPageSchema>;

// The app shows "Seen by" in one list without paging, so one page holds as many as the limit allows.
export const viewersPageSchema = z.object({
  limit: limitSchema.default(50),
  after: timeCursorSchema,
});
export type ViewersPage = z.infer<typeof viewersPageSchema>;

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
const optionalWords = safeText(DESCRIPTION_MAX, { multiline: true, min: 0 })
  .transform((words) => words || undefined)
  .optional();

// Posting an update (decision 0085): one to five files already uploaded, with optional words, feeling and horse.
export const createUpdateSchema = z.object({
  description: optionalWords,
  feeling: z.enum(FEELINGS).optional(),
  horseId: z.uuid().optional(),
  clientId: clientIdSchema,
  media: z
    .array(
      z.object({
        key: z.string().refine(isMediaKey),
        // Only a hint for the app's play bar: the server cannot read it from the file, and nothing relies on it.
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
  description: safeText(DESCRIPTION_MAX, { multiline: true, min: 0 })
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
