import {
  MediaStorage,
  type StoredFile,
} from '../../src/storage/media-storage.js';

// Stands in for S3: a test "uploads" by putting a file here, so nothing reaches AWS.
// The first bytes a real file of each type starts with, so a test file passes the check unless it sets its own.
const REAL_START: Record<string, number[]> = {
  'image/jpeg': [0xff, 0xd8, 0xff, 0xe0],
  'image/png': [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  'image/heic': [0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63],
  'video/mp4': [0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d],
  'video/quicktime': [
    0, 0, 0, 0x14, 0x66, 0x74, 0x79, 0x70, 0x71, 0x74, 0x20, 0x20,
  ],
};

export class FakeMediaStorage extends MediaStorage {
  readonly files = new Map<string, StoredFile>();

  uploadLink(key: string) {
    return Promise.resolve(`https://storage.test/${key}?signed`);
  }

  inspect(key: string) {
    return Promise.resolve(this.files.get(key));
  }

  peek(key: string) {
    const file = this.files.get(key);
    return Promise.resolve(
      file?.firstBytes ??
        Uint8Array.from(REAL_START[file?.contentType ?? ''] ?? []),
    );
  }

  downloadLink(key: string) {
    return Promise.resolve(`https://storage.test/${key}?view`);
  }

  // Set by a test for a file that has been there for a while; every other file is new.
  readonly uploadedAt = new Map<string, Date>();

  list(prefix: string) {
    return Promise.resolve(
      [...this.files.keys()]
        .filter((key) => key.startsWith(prefix))
        .map((key) => ({
          key,
          uploadedAt: this.uploadedAt.get(key) ?? new Date(),
        })),
    );
  }

  failDeleting = false;
  readonly deleted: string[] = [];

  deleteMany(keys: string[]) {
    if (this.failDeleting) return Promise.reject(new Error('Storage is down'));
    for (const key of keys) {
      this.files.delete(key);
      this.deleted.push(key);
    }
    return Promise.resolve();
  }
}
