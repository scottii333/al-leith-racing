import type { MediaStorage } from '../storage/media-storage.js';
import { checkedMedia } from './media-check.js';

const TRAINER = '3f2b8c1e-5a47-4d6e-9b0a-1c2d3e4f5a6b';
const FILE = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';
const key = `updates/${TRAINER}/${FILE}.jpg`;

const storageWith = (firstBytes: number[]) =>
  ({
    inspect: vi
      .fn()
      .mockResolvedValue({ bytes: 100, contentType: 'image/jpeg' }),
    peek: vi.fn().mockResolvedValue(Uint8Array.from(firstBytes)),
  }) as unknown as MediaStorage;

describe('checkedMedia reads the real first bytes', () => {
  it('takes a file that starts like its type', async () => {
    const files = [{ key, seconds: undefined }];
    await expect(
      checkedMedia(storageWith([0xff, 0xd8, 0xff, 0xe0]), TRAINER, files),
    ).resolves.toEqual([{ key, kind: 'photo', seconds: undefined }]);
  });

  it('refuses a file with the right header and size that is something else', async () => {
    await expect(
      checkedMedia(storageWith([0x25, 0x50, 0x44, 0x46]), TRAINER, [{ key }]),
    ).rejects.toMatchObject({ status: 400 });
  });
});
