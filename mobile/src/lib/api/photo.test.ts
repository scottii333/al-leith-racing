import type { ApiAnswer } from '@/lib/api/client';
import { attachPhoto, deletePhoto, requestPhotoLink } from '@/lib/api/photo';

const ok = (data: unknown): ApiAnswer => ({ ok: true, data });
const fail = (problem: 'refused' | 'network' | 'signed-out' | 'unavailable'): ApiAnswer => ({
  ok: false,
  problem,
});
const link = {
  key: 'horses/h1/p.jpg',
  uploadUrl: 'https://s3.example.com/put?sig=1',
  headers: { 'Content-Type': 'image/jpeg' },
  expiresInSeconds: 900,
};
const horse = { kind: 'horse', id: 'h1' } as const;
const me = { kind: 'me' } as const;

describe('requestPhotoLink', () => {
  it('asks the horse address or the own address with the type and size', async () => {
    const call = jest.fn(() => Promise.resolve(ok(link)));
    await expect(requestPhotoLink(horse, 'image/jpeg', 500, call)).resolves.toEqual({
      key: link.key,
      uploadUrl: link.uploadUrl,
      headers: link.headers,
    });
    expect(call).toHaveBeenCalledWith('/horses/h1/photo/upload', {
      post: { contentType: 'image/jpeg', bytes: 500 },
    });
    await requestPhotoLink(me, 'image/png', 9, call);
    expect(call).toHaveBeenLastCalledWith('/me/photo/upload', {
      post: { contentType: 'image/png', bytes: 9 },
    });
  });

  it('gives the problem when asking fails, and unavailable for an answer of the wrong shape', async () => {
    await expect(
      requestPhotoLink(me, 'image/heic', 9, () => Promise.resolve(fail('network'))),
    ).resolves.toBe('network');
    await expect(
      requestPhotoLink(me, 'image/heic', 9, () => Promise.resolve(ok({ key: 'k' }))),
    ).resolves.toBe('unavailable');
  });

  it('refuses a link that is not https', async () => {
    const plain = { ...link, uploadUrl: 'http://s3.example.com/put' };
    await expect(
      requestPhotoLink(me, 'image/jpeg', 9, () => Promise.resolve(ok(plain))),
    ).resolves.toBe('unavailable');
  });

  it("asks the admin address for a Team trainer's photo", async () => {
    const call = jest.fn(() => Promise.resolve(ok(link)));
    await requestPhotoLink({ kind: 'content-trainer', id: 't/1' }, 'image/png', 7, call);
    expect(call).toHaveBeenCalledWith('/admin/content/trainers/t%2F1/photo/upload', {
      post: { contentType: 'image/png', bytes: 7 },
    });
  });

  it('encodes the horse id into the address', async () => {
    const call = jest.fn(() => Promise.resolve(ok(link)));
    await requestPhotoLink({ kind: 'horse', id: 'a/b' }, 'image/jpeg', 1, call);
    expect(call).toHaveBeenCalledWith('/horses/a%2Fb/photo/upload', expect.anything());
  });
});

describe("a public win's photos", () => {
  const win = { kind: 'content-win', id: 'w1', slot: 'photo' } as const;
  const news = { kind: 'content-win', id: 'w1', slot: 'news-photo' } as const;

  it('uses the admin addresses of the win and of its news photo', async () => {
    const call = jest.fn(() => Promise.resolve(ok(link)));
    await requestPhotoLink(win, 'image/jpeg', 5, call);
    expect(call).toHaveBeenLastCalledWith('/admin/content/wins/w1/photo/upload', expect.anything());
    await requestPhotoLink(news, 'image/png', 5, call);
    expect(call).toHaveBeenLastCalledWith(
      '/admin/content/wins/w1/news-photo/upload',
      expect.anything(),
    );
    await attachPhoto(news, 'k3', call);
    expect(call).toHaveBeenLastCalledWith('/admin/content/wins/w1/news-photo', {
      put: { key: 'k3' },
    });
  });
});

describe('attachPhoto', () => {
  it('puts the key and gives the answer back', async () => {
    const call = jest.fn(() => Promise.resolve(ok({ id: 'h1' })));
    await expect(attachPhoto(horse, 'k1', call)).resolves.toEqual({ data: { id: 'h1' } });
    expect(call).toHaveBeenCalledWith('/horses/h1/photo', { put: { key: 'k1' } });
    await attachPhoto(me, 'k2', call);
    expect(call).toHaveBeenLastCalledWith('/me/photo', { put: { key: 'k2' } });
  });

  it('says the photo did not arrive when our server refuses the key', async () => {
    await expect(attachPhoto(me, 'k', () => Promise.resolve(fail('refused')))).resolves.toBe(
      'upload-failed',
    );
  });

  it('keeps the other problems as they are', async () => {
    await expect(attachPhoto(me, 'k', () => Promise.resolve(fail('network')))).resolves.toBe(
      'network',
    );
    await expect(attachPhoto(me, 'k', () => Promise.resolve(fail('signed-out')))).resolves.toBe(
      'signed-out',
    );
  });
});

describe("a Team trainer's photo", () => {
  const trainer = { kind: 'content-trainer', id: 't1' } as const;

  it('puts the key and deletes on the admin address', async () => {
    const call = jest.fn(() => Promise.resolve(ok({ id: 't1' })));
    await attachPhoto(trainer, 'k', call);
    expect(call).toHaveBeenCalledWith('/admin/content/trainers/t1/photo', { put: { key: 'k' } });
    await deletePhoto(trainer, call);
    expect(call).toHaveBeenLastCalledWith('/admin/content/trainers/t1/photo', { remove: true });
  });
});

describe('deletePhoto', () => {
  it('removes with DELETE on the right address', async () => {
    const call = jest.fn(() => Promise.resolve(ok(null)));
    await expect(deletePhoto(horse, call)).resolves.toBe('removed');
    expect(call).toHaveBeenCalledWith('/horses/h1/photo', { remove: true });
    await deletePhoto(me, call);
    expect(call).toHaveBeenLastCalledWith('/me/photo', { remove: true });
  });

  it('gives the problem when it fails', async () => {
    await expect(deletePhoto(me, () => Promise.resolve(fail('unavailable')))).resolves.toBe(
      'unavailable',
    );
  });
});
