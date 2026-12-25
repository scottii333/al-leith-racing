import { Logger } from '@nestjs/common';
import type { MediaStorage, StoredFile } from '../storage/media-storage.js';
import type { Member } from '../auth/member.js';
import type { DailyUploadsRepository } from './daily-uploads.repository.js';
import { PhotoFiles } from './photo-files.js';
import { UploadLinks } from './upload-links.js';

const ID = '3f2b8c1e-5a47-4d6e-9b0a-1c2d3e4f5a6b';
const OTHER = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
const FILE = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';

const member: Member = {
  id: 'm1',
  fullName: 'Member',
  role: 'trainer',
  isReview: false,
};

const JPEG_START = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]);

function setUp(stored?: StoredFile, firstBytes: Uint8Array = JPEG_START) {
  const storage = {
    peek: vi.fn().mockResolvedValue(firstBytes),
    uploadLink: vi.fn().mockResolvedValue('https://storage.test/up'),
    inspect: vi.fn().mockResolvedValue(stored),
    downloadLink: vi.fn().mockResolvedValue('https://storage.test/view'),
  };
  const days = { count: vi.fn().mockResolvedValue(true) };
  const media = storage as unknown as MediaStorage;
  const uploads = new UploadLinks(
    media,
    days as unknown as DailyUploadsRepository,
  );
  return { storage, days, files: new PhotoFiles(media, uploads) };
}

describe('PhotoFiles.uploadLink', () => {
  it('names the file inside the owner folder, with the ending of its type', async () => {
    const { files, storage } = setUp();
    const link = await files.uploadLink(member, 'horses', ID, {
      contentType: 'image/png',
      bytes: 5000,
    });
    expect(link.key).toMatch(new RegExp(`^horses/${ID}/[0-9a-f-]{36}\\.png$`));
    expect(link).toMatchObject({
      uploadUrl: 'https://storage.test/up',
      headers: { 'Content-Type': 'image/png' },
      expiresInSeconds: 900,
    });
    expect(storage.uploadLink).toHaveBeenCalledExactlyOnceWith(
      link.key,
      'image/png',
      5000,
    );
  });

  it('counts the file for the member who asked, and gives no link once their day is full', async () => {
    const { files, days, storage } = setUp();
    const photo = { contentType: 'image/png', bytes: 5000 } as const;
    await files.uploadLink(member, 'horses', ID, photo);
    expect(days.count).toHaveBeenCalledExactlyOnceWith('m1', 5000);

    days.count.mockResolvedValue(false);
    await expect(
      files.uploadLink(member, 'horses', ID, photo),
    ).rejects.toMatchObject({
      status: 429,
      response: { errorCode: 'daily_upload_limit' },
    });
    expect(storage.uploadLink).toHaveBeenCalledTimes(1);
  });
});

describe('PhotoFiles.check', () => {
  const key = `profiles/${ID}/${FILE}.jpg`;

  it('accepts a photo in the owner folder that is in storage with its type and size', async () => {
    const { files } = setUp({ bytes: 100, contentType: 'image/jpeg' });
    await expect(files.check('profiles', ID, key)).resolves.toBeUndefined();
  });

  it('refuses another owner folder, another kind of folder and a video, without asking storage', async () => {
    const { files, storage } = setUp({ bytes: 100, contentType: 'image/jpeg' });
    for (const [folder, owner, name] of [
      ['profiles', OTHER, key],
      ['horses', ID, key],
      ['profiles', ID, `profiles/${ID}/${FILE}.mp4`],
      ['profiles', ID, `profiles/${ID}/../${OTHER}/${FILE}.jpg`],
    ] as const)
      await expect(files.check(folder, owner, name)).rejects.toMatchObject({
        status: 400,
      });
    expect(storage.inspect).not.toHaveBeenCalled();
  });

  it('refuses a photo that never arrived, the wrong type, empty and too large', async () => {
    for (const stored of [
      undefined,
      { bytes: 100, contentType: 'image/png' },
      { bytes: 0, contentType: 'image/jpeg' },
      { bytes: 10 * 1024 * 1024 + 1, contentType: 'image/jpeg' },
    ])
      await expect(
        setUp(stored).files.check('profiles', ID, key),
      ).rejects.toMatchObject({ status: 400 });
  });
});

describe('PhotoFiles.check by the real first bytes', () => {
  const key = `profiles/${ID}/${FILE}.jpg`;
  const stored = { bytes: 100, contentType: 'image/jpeg' };

  it('refuses a file that says image/jpeg but is not one, whatever it is', async () => {
    for (const start of [
      Uint8Array.from([0x25, 0x50, 0x44, 0x46]),
      Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      new Uint8Array(),
    ])
      await expect(
        setUp(stored, start).files.check('profiles', ID, key),
      ).rejects.toMatchObject({ status: 400 });
  });

  it('does not read the file when the declared type or size is already wrong', async () => {
    const { files, storage } = setUp({ bytes: 100, contentType: 'image/png' });
    await expect(files.check('profiles', ID, key)).rejects.toMatchObject({
      status: 400,
    });
    expect(storage.peek).not.toHaveBeenCalled();
  });
});

describe('PhotoFiles.url', () => {
  it('is null for no photo, without asking storage', async () => {
    const { files, storage } = setUp();
    await expect(files.url(null)).resolves.toBeNull();
    expect(storage.downloadLink).not.toHaveBeenCalled();
  });

  it('gives the viewing link, or null when storage cannot make one', async () => {
    const { files, storage } = setUp();
    await expect(files.url('horses/a/b.jpg')).resolves.toBe(
      'https://storage.test/view',
    );
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    storage.downloadLink.mockRejectedValue(new Error('no storage'));
    await expect(files.url('horses/a/b.jpg')).resolves.toBeNull();
  });
});

describe('PhotoFiles for public content photos', () => {
  it('names the file under content/<kind>/<id>/ and checks it only in that folder', async () => {
    const { files } = setUp({ bytes: 100, contentType: 'image/jpeg' });
    const link = await files.uploadLink(member, 'content-wins', ID, {
      contentType: 'image/jpeg',
      bytes: 5000,
    });
    expect(link.key).toMatch(
      new RegExp(`^content/wins/${ID}/[0-9a-f-]{36}\\.jpg$`),
    );
    await expect(
      files.check('content-wins', ID, link.key),
    ).resolves.toBeUndefined();
    await expect(
      files.check('content-trainers', ID, link.key),
    ).rejects.toMatchObject({ status: 400 });
  });
});
