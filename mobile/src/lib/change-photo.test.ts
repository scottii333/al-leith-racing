import type { ApiAnswer } from '@/lib/api/client';
import {
  changePhoto,
  LISTS_WITH_PEOPLE,
  ownPhotoAfter,
  photoDone,
  sendChosenPhoto,
  type PhotoParts,
  type PhotoResult,
  photoTypeOf,
} from '@/lib/change-photo';

jest.mock('expo-file-system', () => ({ File: jest.fn(), UploadType: {} }));
jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const ok = (data: unknown): ApiAnswer => ({ ok: true, data });
const link = {
  key: 'me/p1.jpg',
  uploadUrl: 'https://s3.example.com/put?sig=1',
  headers: { 'Content-Type': 'image/jpeg' },
  expiresInSeconds: 900,
};
const photo = {
  uri: 'file:///a.jpg',
  width: 400,
  height: 400,
  mimeType: 'image/jpeg',
  bytes: 5000,
};
const me = { kind: 'me' } as const;
const horse = { kind: 'horse', id: 'h1' } as const;

function parts(over: Partial<PhotoParts> = {}) {
  type Mocked = { [K in keyof PhotoParts]: jest.MockedFunction<PhotoParts[K]> };
  const call = jest.fn((path: string): Promise<ApiAnswer> => {
    if (path.endsWith('/upload')) return Promise.resolve(ok(link));
    return Promise.resolve(ok({ id: 'x' }));
  });
  return {
    call,
    upload: jest.fn(() => Promise.resolve(true)),
    sizeOf: jest.fn(() => undefined as number | undefined),
    ...over,
  } as Mocked;
}

describe('photoTypeOf', () => {
  it('uses what the phone said, then the ending of the name', () => {
    expect(photoTypeOf({ uri: 'file:///a', mimeType: 'image/png' })).toBe('image/png');
    expect(photoTypeOf({ uri: 'file:///a.HEIC?x=1' })).toBe('image/heic');
    expect(photoTypeOf({ uri: 'file:///a.jpeg' })).toBe('image/jpeg');
  });

  it('gives nothing for a file that is not a photo', () => {
    expect(photoTypeOf({ uri: 'file:///a.mp4', mimeType: 'video/mp4' })).toBeUndefined();
    expect(photoTypeOf({ uri: 'file:///a.gif' })).toBeUndefined();
  });
});

describe('changePhoto', () => {
  it('asks for a link, sends the file, then attaches the key', async () => {
    const p = parts();
    const result = await changePhoto(horse, { kind: 'set', photo }, p);
    expect(result).toEqual({ saved: { id: 'x' } });
    expect(p.call.mock.calls.map(([path]) => path)).toEqual([
      '/horses/h1/photo/upload',
      '/horses/h1/photo',
    ]);
    expect(p.upload).toHaveBeenCalledWith(photo.uri, expect.objectContaining({ key: link.key }));
  });

  it('reads the size from the phone when the picker did not say it', async () => {
    const p = parts({ sizeOf: jest.fn(() => 777) });
    await changePhoto(me, { kind: 'set', photo: { ...photo, bytes: undefined } }, p);
    expect(p.call).toHaveBeenCalledWith('/me/photo/upload', {
      post: { contentType: 'image/jpeg', bytes: 777 },
    });
  });

  it('attaches nothing when the file did not reach storage', async () => {
    const p = parts({ upload: jest.fn(() => Promise.resolve(false)) });
    expect(await changePhoto(me, { kind: 'set', photo }, p)).toBe('upload-failed');
    expect(p.call).toHaveBeenCalledTimes(1);
  });

  it('sends nothing for a file of the wrong type, an unknown size or over 10 MB', async () => {
    const p = parts();
    for (const bad of [
      { ...photo, mimeType: 'video/mp4', uri: 'file:///a.mp4' },
      { ...photo, bytes: undefined },
      { ...photo, bytes: 10 * 1024 * 1024 + 1 },
    ]) {
      expect(await changePhoto(me, { kind: 'set', photo: bad }, p)).toBe('upload-failed');
    }
    expect(p.call).not.toHaveBeenCalled();
  });

  it('gives our server problem when the link cannot be had', async () => {
    const p = parts({
      call: jest.fn(() => Promise.resolve<ApiAnswer>({ ok: false, problem: 'network' })),
    });
    expect(await changePhoto(me, { kind: 'set', photo }, p)).toBe('network');
    expect(p.upload).not.toHaveBeenCalled();
  });

  it('says the photo did not arrive when our server refuses the key', async () => {
    const call = jest.fn((path: string): Promise<ApiAnswer> =>
      Promise.resolve(path.endsWith('/upload') ? ok(link) : { ok: false, problem: 'refused' }),
    );
    expect(await changePhoto(me, { kind: 'set', photo }, parts({ call }))).toBe('upload-failed');
  });

  it('removes with one call and no file', async () => {
    const p = parts();
    expect(await changePhoto(horse, { kind: 'remove' }, p)).toBe('removed');
    expect(p.call).toHaveBeenCalledWith('/horses/h1/photo', { remove: true });
    expect(p.upload).not.toHaveBeenCalled();
  });
});

describe('ownPhotoAfter', () => {
  it('reads the photo link from the account our server sent back', () => {
    const account = {
      id: 'u1',
      role: 'trainer',
      fullName: 'Karl',
      photoUrl: 'https://c.test/p.jpg?s=1',
    };
    expect(ownPhotoAfter({ saved: account })).toBe('https://c.test/p.jpg?s=1');
  });

  it('has none after a removal, a problem, or an answer we cannot use', () => {
    expect(ownPhotoAfter('removed')).toBeUndefined();
    expect(ownPhotoAfter('network')).toBeUndefined();
    expect(ownPhotoAfter({ saved: { nothing: true } })).toBeUndefined();
    expect(
      ownPhotoAfter({ saved: { id: 'u1', role: 'trainer', photoUrl: 'http://c.test/p.jpg' } }),
    ).toBeUndefined();
  });
});

describe('LISTS_WITH_PEOPLE', () => {
  it('covers every saved list that draws a person', () => {
    expect(LISTS_WITH_PEOPLE).toEqual(
      expect.arrayContaining(['updates', 'update-comments', 'update-likers', 'update-views']),
    );
  });
});

describe('photoDone', () => {
  it('is true for a kept or removed photo and false for every problem', () => {
    expect(photoDone({ saved: {} })).toBe(true);
    expect(photoDone('removed')).toBe(true);
    for (const problem of ['upload-failed', 'network', 'refused', 'signed-out'] as const) {
      expect(photoDone(problem)).toBe(false);
    }
  });
});

describe('sendChosenPhoto', () => {
  const choice = { kind: 'set', photo } as const;

  it('has nothing to send when no photo was chosen', async () => {
    const change = jest.fn();
    expect(await sendChosenPhoto(undefined, 'h1', change)).toBeUndefined();
    expect(change).not.toHaveBeenCalled();
  });

  it('sends the choice for the saved horse', async () => {
    const change = jest.fn(() => Promise.resolve<PhotoResult>({ saved: {} }));
    expect(await sendChosenPhoto(choice, 'h1', change)).toEqual({ saved: {} });
    expect(change).toHaveBeenCalledWith('h1', choice);
  });

  it('says the photo did not arrive when sending fails or the horse id is unknown', async () => {
    const failing = jest.fn(() => Promise.resolve<PhotoResult>('upload-failed'));
    expect(await sendChosenPhoto(choice, 'h1', failing)).toBe('upload-failed');
    expect(await sendChosenPhoto(choice, undefined, failing)).toBe('upload-failed');
    expect(failing).toHaveBeenCalledTimes(1);
  });
});
