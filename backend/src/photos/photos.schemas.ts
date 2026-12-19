import { z } from 'zod';
import { PHOTO_KEY, PHOTO_TYPES, photoMaxBytes } from './photo-rules.js';

// The app asks for a link to upload one photo; the type and size are checked here, again by S3 and when attaching.
export const photoUploadSchema = z
  .object({
    contentType: z.enum(PHOTO_TYPES),
    bytes: z.number().int().min(1),
  })
  .refine(({ contentType, bytes }) => bytes <= photoMaxBytes(contentType), {
    path: ['bytes'],
    message: 'The photo is too large',
  });
export type PhotoUpload = z.infer<typeof photoUploadSchema>;

// The shape only; whose folder it is in and what S3 really holds are checked in PhotoFiles.
export const attachPhotoSchema = z.object({
  key: z.string().max(200).regex(PHOTO_KEY, 'Not a photo from this app'),
});
export type AttachPhoto = z.infer<typeof attachPhotoSchema>;
