import { S3Client } from '@aws-sdk/client-s3';
import { S3MediaStorage } from './media-storage.js';

// Fake keys: the link is only signed here, never sent to AWS.
const client = new S3Client({
  region: 'eu-north-1',
  credentials: { accessKeyId: 'AKIATESTTESTTESTTEST', secretAccessKey: 'test' },
});
const storage = new S3MediaStorage('alr-test-media', client);

describe('S3MediaStorage links', () => {
  it('signs the type and the size of an upload, so S3 refuses any other', async () => {
    const url = new URL(
      await storage.uploadLink('updates/a/b.jpg', 'image/jpeg', 1234),
    );
    expect(url.hostname).toBe('alr-test-media.s3.eu-north-1.amazonaws.com');
    expect(url.pathname).toBe('/updates/a/b.jpg');
    const signed = url.searchParams.get('X-Amz-SignedHeaders') ?? '';
    expect(signed).toContain('content-type');
    expect(signed).toContain('content-length');
    expect(url.searchParams.get('X-Amz-Expires')).toBe('900');
  });

  it('gives a viewing link that lasts an hour', async () => {
    const url = new URL(await storage.downloadLink('updates/a/b.jpg'));
    expect(url.searchParams.get('X-Amz-Expires')).toBe('3600');
  });
});

describe('S3MediaStorage.inspect', () => {
  const answering = (send: () => Promise<unknown>) =>
    new S3MediaStorage('alr-test-media', { send } as unknown as S3Client);

  it('says what S3 holds for a file that is there', async () => {
    const storage = answering(() =>
      Promise.resolve({ ContentLength: 12, ContentType: 'image/jpeg' }),
    );
    expect(await storage.inspect('updates/a/b.jpg')).toEqual({
      bytes: 12,
      contentType: 'image/jpeg',
    });
  });

  it('gives nothing for a file that never arrived (S3 NotFound)', async () => {
    const storage = answering(() =>
      Promise.reject(Object.assign(new Error('missing'), { name: 'NotFound' })),
    );
    expect(await storage.inspect('updates/a/b.jpg')).toBeUndefined();
  });

  it('lets any other problem through, so a wrong permission is never mistaken for a missing file', async () => {
    const storage = answering(() =>
      Promise.reject(Object.assign(new Error('denied'), { name: 'Forbidden' })),
    );
    await expect(storage.inspect('updates/a/b.jpg')).rejects.toThrow('denied');
  });
});

describe('S3MediaStorage.peek', () => {
  it('asks S3 for only the first bytes of the file, never the whole file', async () => {
    const send = vi.fn().mockResolvedValue({
      Body: {
        transformToByteArray: () => Promise.resolve(Uint8Array.of(1, 2)),
      },
    });
    const storage = new S3MediaStorage('alr-test-media', {
      send,
    } as unknown as S3Client);
    expect(await storage.peek('updates/a/b.jpg')).toEqual(Uint8Array.of(1, 2));
    expect(send.mock.calls[0]![0].input).toMatchObject({
      Key: 'updates/a/b.jpg',
      Range: 'bytes=0-15',
    });
  });
});

describe('S3MediaStorage.list', () => {
  const day = new Date('2026-12-01T00:00:00Z');

  it('reads every page of a folder, not only the first', async () => {
    const send = vi
      .fn()
      .mockResolvedValueOnce({
        Contents: [{ Key: 'updates/a/1.jpg', LastModified: day }],
        NextContinuationToken: 'page-2',
      })
      .mockResolvedValueOnce({
        Contents: [{ Key: 'updates/a/2.jpg', LastModified: day }],
      });
    const storage = new S3MediaStorage('alr-test-media', {
      send,
    } as unknown as S3Client);
    expect(await storage.list('updates/')).toEqual([
      { key: 'updates/a/1.jpg', uploadedAt: day },
      { key: 'updates/a/2.jpg', uploadedAt: day },
    ]);
    expect(send.mock.calls.map(([sent]) => sent.input)).toEqual([
      { Bucket: 'alr-test-media', Prefix: 'updates/' },
      {
        Bucket: 'alr-test-media',
        Prefix: 'updates/',
        ContinuationToken: 'page-2',
      },
    ]);
  });

  it('gives nothing for an empty folder', async () => {
    const storage = new S3MediaStorage('alr-test-media', {
      send: () => Promise.resolve({}),
    } as unknown as S3Client);
    expect(await storage.list('horses/')).toEqual([]);
  });
});

describe('S3MediaStorage.deleteMany', () => {
  it('sends the names in batches of at most 1000 and stays quiet when all went', async () => {
    const send = vi.fn(() => Promise.resolve({}));
    const storage = new S3MediaStorage('alr-test-media', {
      send,
    } as unknown as S3Client);
    const keys = Array.from({ length: 2500 }, (_, i) => `updates/a/${i}.mp4`);
    await storage.deleteMany(keys);
    expect(send).toHaveBeenCalledTimes(3);
  });

  it('sends nothing for no files', async () => {
    const send = vi.fn(() => Promise.resolve({}));
    const storage = new S3MediaStorage('alr-test-media', {
      send,
    } as unknown as S3Client);
    await storage.deleteMany([]);
    expect(send).not.toHaveBeenCalled();
  });

  it('fails when S3 says a file was not deleted, so it is not counted as done', async () => {
    const storage = new S3MediaStorage('alr-test-media', {
      send: () => Promise.resolve({ Errors: [{ Key: 'updates/a/b.mp4' }] }),
    } as unknown as S3Client);
    await expect(storage.deleteMany(['updates/a/b.mp4'])).rejects.toThrow(
      '1 files were not deleted',
    );
  });
});
