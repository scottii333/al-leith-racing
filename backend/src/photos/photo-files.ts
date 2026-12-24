import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import type { Member } from '../auth/member.js';
import { MediaStorage } from '../storage/media-storage.js';
import {
  PHOTO_KEY,
  photoKeyPrefix,
  photoMaxBytes,
  photoTypeOfKey,
  type PhotoFolder,
} from './photo-rules.js';
import { matchesType } from '../storage/media-signature.js';
import type { PhotoUpload } from './photos.schemas.js';
import { UploadLinks } from './upload-links.js';

// The one place that asks for a photo's upload link, checks that it arrived, and turns it into a viewing link (decision 0089).
@Injectable()
export class PhotoFiles {
  private readonly logger = new Logger(PhotoFiles.name);

  constructor(
    private readonly storage: MediaStorage,
    private readonly uploads: UploadLinks,
  ) {}

  uploadLink(
    member: Member,
    folder: PhotoFolder,
    ownerId: string,
    input: PhotoUpload,
  ) {
    return this.uploads.make(member, photoKeyPrefix(folder, ownerId), input);
  }

  // The photo must be in the owner's folder and really in storage with its type and size, as for an update's files (R4).
  async check(folder: PhotoFolder, ownerId: string, key: string) {
    const type = photoTypeOfKey(key);
    if (
      !type ||
      !PHOTO_KEY.test(key) ||
      !key.startsWith(photoKeyPrefix(folder, ownerId))
    )
      throw new BadRequestException('This photo is not yours to use');
    const stored = await this.storage.inspect(key);
    if (!stored)
      throw new BadRequestException('The photo did not arrive. Try again.');
    if (
      stored.contentType !== type ||
      stored.bytes < 1 ||
      stored.bytes > photoMaxBytes(type)
    )
      throw new BadRequestException('The photo is the wrong type or too large');
    if (!matchesType(type, await this.storage.peek(key)))
      throw new BadRequestException('The photo is the wrong type or too large');
  }

  // Presigning is local work with no network call, so a whole list costs little. A photo that cannot get a link is left out, so a storage problem never hides a list.
  async url(key: string | null): Promise<string | null> {
    if (!key) return null;
    try {
      return await this.storage.downloadLink(key);
    } catch (error) {
      this.logger.warn(`No link for a photo: ${(error as Error).message}`);
      return null;
    }
  }
}
