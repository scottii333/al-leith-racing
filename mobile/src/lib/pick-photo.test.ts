import {
  checkMedia,
  checkPhoto,
  MAX_PHOTO_BYTES,
  MAX_VIDEO_BYTES,
  mergeMedia,
  type PickedMedia,
} from './pick-photo';

jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));

const photo = { uri: 'file:///photo.jpg', width: 1200, height: 1200 };

describe('checkPhoto', () => {
  it('accepts a JPEG, PNG or HEIC photo within the size limit', () => {
    for (const mimeType of ['image/jpeg', 'image/png', 'image/heic', 'IMAGE/JPEG']) {
      expect(checkPhoto({ ...photo, mimeType, fileSize: 2_000_000 })).toEqual({
        ok: true,
        photo: { ...photo, mimeType: mimeType.toLowerCase(), bytes: 2_000_000 },
      });
    }
  });

  it('names an iPhone HEIF photo HEIC, as our server does, and keeps its size for sending', () => {
    expect(checkPhoto({ ...photo, mimeType: 'image/heif', fileSize: 900 })).toEqual({
      ok: true,
      photo: { ...photo, mimeType: 'image/heic', bytes: 900 },
    });
  });

  it('refuses a photo over 10 MB', () => {
    expect(checkPhoto({ ...photo, mimeType: 'image/jpeg', fileSize: MAX_PHOTO_BYTES + 1 })).toEqual(
      {
        ok: false,
        problem: 'tooLarge',
      },
    );
  });

  it('refuses a file that is not a photo', () => {
    expect(checkPhoto({ ...photo, mimeType: 'video/mp4', fileSize: 1000 })).toEqual({
      ok: false,
      problem: 'wrongType',
    });
  });

  it('accepts a photo when the phone does not say its type or size (the server checks again)', () => {
    expect(checkPhoto(photo)).toEqual({ ok: true, photo });
  });
});

describe('checkMedia', () => {
  it('accepts a video, marked as one', () => {
    expect(
      checkMedia({
        ...photo,
        type: 'video',
        mimeType: 'video/mp4',
        fileSize: 5_000_000,
        duration: 12_400,
      }),
    ).toEqual({
      ok: true,
      media: { ...photo, kind: 'video', mimeType: 'video/mp4', bytes: 5_000_000, seconds: 12 },
    });
  });

  it('accepts a photo, marked as one', () => {
    expect(
      checkMedia({ ...photo, type: 'image', mimeType: 'image/jpeg', fileSize: 2_000_000 }),
    ).toEqual({
      ok: true,
      media: { ...photo, kind: 'photo', mimeType: 'image/jpeg', bytes: 2_000_000 },
    });
  });

  it('writes a HEIF photo as HEIC, the name our server uses', () => {
    const checked = checkMedia({ ...photo, type: 'image', mimeType: 'image/heif' });
    expect(checked.ok && checked.media.mimeType).toBe('image/heic');
  });

  it('refuses a photo that is too large or of an unknown type', () => {
    expect(
      checkMedia({
        ...photo,
        type: 'image',
        mimeType: 'image/jpeg',
        fileSize: MAX_PHOTO_BYTES + 1,
      }),
    ).toEqual({ ok: false, problem: 'photoTooLarge' });
    expect(checkMedia({ ...photo, type: 'image', mimeType: 'image/gif' })).toEqual({
      ok: false,
      problem: 'wrongType',
    });
  });

  it('refuses a video over the limit or of an unknown type', () => {
    expect(checkMedia({ ...photo, type: 'video', fileSize: MAX_VIDEO_BYTES + 1 })).toEqual({
      ok: false,
      problem: 'tooLarge',
    });
    expect(checkMedia({ ...photo, type: 'video', mimeType: 'video/x-msvideo' })).toEqual({
      ok: false,
      problem: 'wrongType',
    });
  });
});

describe('mergeMedia', () => {
  const item = (name: string): PickedMedia => ({ ...photo, uri: `file:///${name}`, kind: 'photo' });

  it('keeps the same file once', () => {
    const merged = mergeMedia([item('a')], [item('a'), item('b'), item('b')], 5);
    expect(merged.map((m) => m.uri)).toEqual(['file:///a', 'file:///b']);
  });

  it('never goes past the limit', () => {
    const many = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(item);
    expect(mergeMedia([], many, 5)).toHaveLength(5);
  });

  it('adds new files after the ones an edited update already holds, up to the limit', () => {
    const held = [1, 2, 3, 4].map((n) => ({ id: `m-${n}`, uri: `https://cdn.example.com/${n}` }));
    const merged = mergeMedia<{ uri: string; id?: string }>(held, [item('a'), item('b')], 5);
    expect(merged.map((m) => m.uri).at(-1)).toBe('file:///a');
    expect(merged).toHaveLength(5);
  });
});
