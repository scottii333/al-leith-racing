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
