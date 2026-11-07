import { checkMedia, checkPhoto, MAX_PHOTO_BYTES, MAX_VIDEO_BYTES } from './pick-photo';

jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));

const photo = { uri: 'file:///photo.jpg', width: 1200, height: 1200 };

describe('checkPhoto', () => {
  it('accepts a JPEG, PNG or HEIC photo within the size limit', () => {
    for (const mimeType of ['image/jpeg', 'image/png', 'image/heic', 'IMAGE/JPEG']) {
      expect(checkPhoto({ ...photo, mimeType, fileSize: 2_000_000 })).toEqual({ ok: true, photo });
    }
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
  it('accepts a photo and a video, each marked with its kind', () => {
    expect(checkMedia({ ...photo, type: 'image', mimeType: 'image/jpeg' })).toEqual({
      ok: true,
      media: { ...photo, kind: 'photo' },
    });
    expect(
      checkMedia({ ...photo, type: 'video', mimeType: 'video/mp4', fileSize: 5_000_000 }),
    ).toEqual({
      ok: true,
      media: { ...photo, kind: 'video' },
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

  it('checks a photo with the photo limit', () => {
    expect(checkMedia({ ...photo, type: 'image', fileSize: MAX_PHOTO_BYTES + 1 })).toEqual({
      ok: false,
      problem: 'tooLarge',
    });
  });
});
