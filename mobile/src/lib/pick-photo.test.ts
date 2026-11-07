import { checkPhoto, MAX_PHOTO_BYTES } from './pick-photo';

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
