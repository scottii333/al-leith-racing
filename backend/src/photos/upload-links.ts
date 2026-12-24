import { randomUUID } from 'node:crypto';
import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import type { Member } from '../auth/member.js';
import { MediaStorage, UPLOAD_LINK_SECONDS } from '../storage/media-storage.js';
import { MEDIA_TYPES, type MediaContentType } from '../storage/media-types.js';
import { DailyUploadsRepository } from './daily-uploads.repository.js';

// The app decides by `errorCode`: "slow down" passes in a minute, this only tomorrow.
const dayIsFull = () =>
  new HttpException(
    {
      statusCode: 429,
      error: 'Too Many Requests',
      message: 'You have sent a lot of files today. Try again tomorrow.',
      errorCode: 'daily_upload_limit',
    },
    HttpStatus.TOO_MANY_REQUESTS,
  );

// The one place that gives an upload link, so every link counts towards the day of the member who asked (OWASP API4).
@Injectable()
export class UploadLinks {
  constructor(
    private readonly storage: MediaStorage,
    private readonly days: DailyUploadsRepository,
  ) {}

  // The name is made here, in the folder the caller chose, so the app never decides where a file goes.
  async make(
    member: Member,
    folder: string,
    { contentType, bytes }: { contentType: MediaContentType; bytes: number },
  ) {
    if (!(await this.days.count(member.id, bytes))) throw dayIsFull();
    const key = `${folder}${randomUUID()}.${MEDIA_TYPES[contentType].ext}`;
    return {
      key,
      uploadUrl: await this.storage.uploadLink(key, contentType, bytes),
      headers: { 'Content-Type': contentType },
      expiresInSeconds: UPLOAD_LINK_SECONDS,
    };
  }
}
