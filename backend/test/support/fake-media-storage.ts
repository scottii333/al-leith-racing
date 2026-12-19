import {
  MediaStorage,
  type StoredFile,
} from '../../src/updates/media-storage.js';

// Stands in for S3: a test "uploads" by putting a file here, so nothing reaches AWS.
export class FakeMediaStorage extends MediaStorage {
  readonly files = new Map<string, StoredFile>();

  uploadLink(key: string) {
    return Promise.resolve(`https://storage.test/${key}?signed`);
  }

  inspect(key: string) {
    return Promise.resolve(this.files.get(key));
  }

  downloadLink(key: string) {
    return Promise.resolve(`https://storage.test/${key}?view`);
  }
}
