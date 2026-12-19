import { createUpdate, readUploadLink, requestUploadLink } from '@/lib/api/post-update';

const good = {
  key: 'updates/a/b.jpg',
  uploadUrl: 'https://b.s3.amazonaws.com/x?s=1',
  headers: { 'Content-Type': 'image/jpeg' },
};

describe('readUploadLink', () => {
  it('keeps a well-formed link', () => {
    expect(readUploadLink({ ...good, expiresInSeconds: 900 })).toEqual(good);
  });

  it.each([
    ['an address that is not https', { ...good, uploadUrl: 'http://b.example.com/x' }],
    ['no key', { ...good, key: '' }],
    ['headers that are not text', { ...good, headers: { a: 1 } }],
    ['no headers', { key: good.key, uploadUrl: good.uploadUrl }],
    ['nothing', null],
  ])('drops %s', (_, data) => {
    expect(readUploadLink(data)).toBeUndefined();
  });
});

describe('requestUploadLink and createUpdate', () => {
  it("turns our server's problems into the form's problems", async () => {
    const call = jest.fn().mockResolvedValue({ ok: false, problem: 'no-pass' });
    expect(await requestUploadLink('image/png', 5, call)).toBe('network');
    expect(await createUpdate({ media: [{ key: 'k' }] }, call)).toBe('network');
  });

  it('treats an odd answer as not available', async () => {
    const call = jest.fn().mockResolvedValue({ ok: true, data: { nothing: true } });
    expect(await requestUploadLink('image/png', 5, call)).toBe('unavailable');
  });
});
