import { postUpdate, uploadTypeOf } from '@/lib/post-update';
import type { PickedMedia } from '@/lib/pick-photo';

const photo: PickedMedia = {
  uri: 'file:///a.jpg',
  width: 10,
  height: 10,
  kind: 'photo',
  mimeType: 'image/jpeg',
  bytes: 1000,
};
const video: PickedMedia = {
  uri: 'file:///b.mov',
  width: 10,
  height: 10,
  kind: 'video',
  bytes: 5000,
  seconds: 12,
};
const link = (key: string) => ({
  ok: true,
  data: {
    key,
    uploadUrl: `https://bucket.s3.example.com/${key}?signed`,
    headers: { 'Content-Type': 'x' },
  },
});
const id = '01900000-0000-7000-8000-000000000001';

function parts(overrides: { upload?: boolean; create?: unknown } = {}) {
  let n = 0;
  const call = jest.fn((path: string) =>
    Promise.resolve(
      path === '/updates/uploads'
        ? link(`updates/t/${++n}.jpg`)
        : (overrides.create ?? { ok: true, data: { id } }),
    ),
  );
  const upload = jest.fn().mockResolvedValue(overrides.upload ?? true);
  return { call, upload, sizeOf: jest.fn(() => 777) } as never as Parameters<
    typeof postUpdate
  >[1] & {
    call: jest.Mock;
    upload: jest.Mock;
  };
}

describe('uploadTypeOf', () => {
  it('trusts a type we take, else reads the ending of the name', () => {
    expect(uploadTypeOf(photo)).toBe('image/jpeg');
    expect(uploadTypeOf(video)).toBe('video/quicktime');
    expect(uploadTypeOf({ uri: 'file:///c.HEIC?x=1', mimeType: 'image/x' })).toBe('image/heic');
    expect(uploadTypeOf({ uri: 'file:///c.gif' })).toBeUndefined();
  });
});

describe('postUpdate', () => {
  it('sends every file, then makes the update from the names our server gave', async () => {
    const p = parts();
    const result = await postUpdate(
      { media: [photo, video], horseId: 'h1', feeling: 'proud', description: 'Hello' },
      p as never,
    );
    expect(result).toEqual({ posted: id });
    expect(p!.call).toHaveBeenNthCalledWith(1, '/updates/uploads', {
      post: { contentType: 'image/jpeg', bytes: 1000 },
    });
    expect(p!.call).toHaveBeenNthCalledWith(2, '/updates/uploads', {
      post: { contentType: 'video/quicktime', bytes: 5000 },
    });
    expect(p!.call).toHaveBeenLastCalledWith('/updates', {
      post: {
        media: [{ key: 'updates/t/1.jpg' }, { key: 'updates/t/2.jpg', seconds: 12 }],
        horseId: 'h1',
        feeling: 'proud',
        description: 'Hello',
      },
    });
    expect(p!.upload).toHaveBeenCalledTimes(2);
  });

  it('sends the send id along so a repeated post is saved once', async () => {
    const p = parts();
    await postUpdate({ media: [photo], clientId: id }, p as never);
    expect(p!.call).toHaveBeenLastCalledWith('/updates', {
      post: { media: [{ key: 'updates/t/1.jpg' }], clientId: id },
    });
  });

  it('makes nothing when a file did not reach storage', async () => {
    const p = parts({ upload: false });
    expect(await postUpdate({ media: [photo] }, p as never)).toBe('upload-failed');
    expect(p!.call).toHaveBeenCalledTimes(1);
  });

  it("stops with our server's problem when it refuses a link", async () => {
    const call = jest.fn().mockResolvedValue({ ok: false, problem: 'refused' });
    const upload = jest.fn();
    expect(await postUpdate({ media: [photo] }, { call, upload, sizeOf: () => 1 } as never)).toBe(
      'refused',
    );
    expect(upload).not.toHaveBeenCalled();
  });

  it('reads the size from the file when the phone gave none, and refuses a file of unknown type or size', async () => {
    const p = parts();
    await postUpdate({ media: [{ ...photo, bytes: undefined }] }, p as never);
    expect(p!.call).toHaveBeenNthCalledWith(1, '/updates/uploads', {
      post: { contentType: 'image/jpeg', bytes: 777 },
    });
    expect(
      await postUpdate(
        { media: [{ ...photo, uri: 'file:///x.gif', mimeType: undefined }] },
        p as never,
      ),
    ).toBe('upload-failed');
    const empty = { ...parts(), sizeOf: () => undefined };
    expect(await postUpdate({ media: [{ ...photo, bytes: undefined }] }, empty as never)).toBe(
      'upload-failed',
    );
  });

  it.each([
    [{ ok: false, problem: 'network' }, 'network'],
    [{ ok: false, problem: 'unavailable' }, 'unavailable'],
    [{ ok: true, data: { id: 'bad' } }, 'unavailable'],
  ])('turns the last answer %j into %s', async (create, expected) => {
    expect(await postUpdate({ media: [photo] }, parts({ create }) as never)).toBe(expected);
  });
});
