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
