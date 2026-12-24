import {
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { ServiceUnavailableException } from '@nestjs/common';
import { SIGNATURE_BYTES } from './media-signature.js';

export type StoredFile = {
  bytes: number;
  contentType: string | undefined;
  // Only the test copy of storage sets this, to play a file whose bytes do not match its type.
  firstBytes?: Uint8Array;
};

export type ListedFile = { key: string; uploadedAt: Date };

// The file storage (S3) is behind this door, so tests can swap in their own copy and never reach AWS.
export abstract class MediaStorage {
  // A one-file, short-lived link the phone uploads to; it is only valid for this exact type and size.
  abstract uploadLink(
    key: string,
    contentType: string,
    bytes: number,
  ): Promise<string>;
  // What S3 really holds under this key, or nothing when the upload never arrived.
  abstract inspect(key: string): Promise<StoredFile | undefined>;
  // The first bytes of the stored file, to check what it really is and not only what the uploader declared.
  abstract peek(key: string): Promise<Uint8Array>;
  abstract downloadLink(key: string): Promise<string>;
  // Every file whose name starts with this, for the nightly clean-up (decision 0122).
  abstract list(prefix: string): Promise<ListedFile[]>;
  // Erases the files for good (account deletion, R21); a name that is already gone is not an error.
  abstract deleteMany(keys: string[]): Promise<void>;
}

// Short on purpose: a link only has to last as long as one upload or one viewing.
export const UPLOAD_LINK_SECONDS = 15 * 60;
const DOWNLOAD_LINK_SECONDS = 60 * 60;

// AWS access comes from a role, never a stored key: AWS_PROFILE on the developer computer, the task role on AWS.
export class S3MediaStorage extends MediaStorage {
  constructor(
    private readonly bucket: string,
    // The checksum is added only when S3 asks for it, so a signed upload link stays valid for the real file.
    private readonly client = new S3Client({
      requestChecksumCalculation: 'WHEN_REQUIRED',
    }),
  ) {
    super();
  }

  uploadLink(key: string, contentType: string, bytes: number) {
    return getSignedUrl(
      this.client,
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        ContentType: contentType,
        ContentLength: bytes,
      }),
      {
        expiresIn: UPLOAD_LINK_SECONDS,
        // Signed headers cannot be changed on the way: S3 refuses any other type or size than the ones we checked.
        signableHeaders: new Set(['content-type', 'content-length']),
      },
    );
  }

  async inspect(key: string) {
    try {
      const head = await this.client.send(
        new HeadObjectCommand({ Bucket: this.bucket, Key: key }),
      );
      return { bytes: head.ContentLength ?? 0, contentType: head.ContentType };
    } catch (error) {
      if ((error as { name?: string }).name === 'NotFound') return undefined;
      throw error;
    }
  }

  async peek(key: string) {
    const object = await this.client.send(
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Range: `bytes=0-${SIGNATURE_BYTES - 1}`,
      }),
    );
    return (await object.Body?.transformToByteArray()) ?? new Uint8Array();
  }

  downloadLink(key: string) {
    return getSignedUrl(
      this.client,
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      { expiresIn: DOWNLOAD_LINK_SECONDS },
    );
  }

  async list(prefix: string) {
    const files: ListedFile[] = [];
    let next: string | undefined;
    do {
      const page = await this.client.send(
        new ListObjectsV2Command({
          Bucket: this.bucket,
          Prefix: prefix,
          ContinuationToken: next,
        }),
      );
      for (const { Key, LastModified } of page.Contents ?? [])
        if (Key && LastModified)
          files.push({ key: Key, uploadedAt: LastModified });
      next = page.NextContinuationToken;
    } while (next);
    return files;
  }

  async deleteMany(keys: string[]) {
    for (let i = 0; i < keys.length; i += DELETE_BATCH) {
      const answer = await this.client.send(
        new DeleteObjectsCommand({
          Bucket: this.bucket,
          Delete: {
            Objects: keys.slice(i, i + DELETE_BATCH).map((Key) => ({ Key })),
            Quiet: true,
          },
        }),
      );
      // Quiet mode lists only the names that failed, so a refused one is not mistaken for done.
      if (answer.Errors?.length)
        throw new Error(`${answer.Errors.length} files were not deleted`);
    }
  }
}

// S3 takes at most this many names in one delete call.
const DELETE_BATCH = 1000;

// Used when no bucket is set (a computer without the development storage): posting says so, the rest works.
export class NoMediaStorage extends MediaStorage {
  uploadLink(): Promise<string> {
    return this.unavailable();
  }
  inspect(): Promise<StoredFile | undefined> {
    return this.unavailable();
  }
  peek(): Promise<Uint8Array> {
    return this.unavailable();
  }
  downloadLink(): Promise<string> {
    return this.unavailable();
  }
  list(): Promise<ListedFile[]> {
    return this.unavailable();
  }
  // Without a bucket there are no files, so there is nothing to erase.
  deleteMany(): Promise<void> {
    return Promise.resolve();
  }
  private unavailable(): Promise<never> {
    return Promise.reject(
      new ServiceUnavailableException(
        'Photos and videos are not available yet',
      ),
    );
  }
}
