import { BadRequestException } from '@nestjs/common';
import { pgErrorCode, UNIQUE_VIOLATION } from '../database/errors.js';
import { matchesType } from '../storage/media-signature.js';
import type { MediaStorage } from '../storage/media-storage.js';
import { contentTypeOfKey, MEDIA_TYPES } from '../storage/media-types.js';
import { mediaKeyPrefix } from './media-rules.js';

// A file used by another update already: the same answer as any other file that is not theirs to use.
export function fileInUse(error: unknown): unknown {
  return pgErrorCode(error) === UNIQUE_VIOLATION
    ? new BadRequestException('A file is not yours or is used twice')
    : error;
}

// Every new file must be in the trainer's own folder, used once, and really in storage with its type and size (R4).
export async function checkedMedia(
  storage: MediaStorage,
  trainerId: string,
  files: { key: string; seconds?: number | undefined }[],
) {
  const keys = files.map((file) => file.key);
  if (
    new Set(keys).size !== keys.length ||
    !keys.every((key) => key.startsWith(mediaKeyPrefix(trainerId)))
  )
    throw new BadRequestException('A file is not yours or is used twice');
  return Promise.all(
    files.map(async ({ key, seconds }) => {
      const type = contentTypeOfKey(key)!;
      const { kind, maxBytes } = MEDIA_TYPES[type];
      const stored = await storage.inspect(key);
      if (!stored)
        throw new BadRequestException('A file did not arrive. Try again.');
      if (
        stored.contentType !== type ||
        stored.bytes < 1 ||
        stored.bytes > maxBytes
      )
        throw new BadRequestException('A file is the wrong type or too large');
      if (!matchesType(type, await storage.peek(key)))
        throw new BadRequestException('A file is the wrong type or too large');
      return { key, kind, seconds };
    }),
  );
}
