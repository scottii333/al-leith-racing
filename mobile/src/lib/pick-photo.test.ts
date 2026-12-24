import { launchImageLibraryAsync } from 'expo-image-picker';
import { Platform } from 'react-native';

import { sizeOfFile } from '@/lib/upload-file';

import {
  checkMedia,
  checkPhoto,
  MAX_PHOTO_BYTES,
  MAX_VIDEO_BYTES,
  mergeMedia,
  type PickedMedia,
  pickMedia,
  pickPhoto,
} from './pick-photo';

jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(),
  VideoExportPreset: { H264_1920x1080: 7 },
}));
jest.mock('@/lib/upload-file', () => ({ sizeOfFile: jest.fn() }));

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

  it('refuses the kinds an iPhone hands over untouched and our server does not take', () => {
    for (const kind of ['webp', 'avif', 'gif', 'tiff', 'bmp']) {
      expect(checkPhoto({ ...photo, mimeType: `image/${kind}`, fileSize: 1000 })).toEqual({
        ok: false,
        problem: 'wrongType',
      });
    }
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

  it('keeps every held file that has no link, since an edit would otherwise lose it', () => {
    const held = [{ id: 'm-1' }, { id: 'm-2' }];
    const merged = mergeMedia<{ uri?: string; id?: string }>(held, [item('a')], 5);
    expect(merged).toEqual([...held, item('a')]);
  });
});

describe('what the phone is asked for', () => {
  beforeEach(() =>
    jest.mocked(launchImageLibraryAsync).mockResolvedValue({ canceled: true } as never),
  );

  // Under full quality the phone writes the photo again, which leaves its notes behind on an iPhone.
  it('asks for one photo, written again and without its notes', async () => {
    expect(await pickPhoto()).toBeUndefined();
    expect(launchImageLibraryAsync).toHaveBeenLastCalledWith({
      mediaTypes: ['images'],
      quality: 0.8,
      exif: false,
    });
  });

  it('asks for photos and videos the same way, with videos at most Full HD', async () => {
    expect(await pickMedia(3)).toBeUndefined();
    expect(launchImageLibraryAsync).toHaveBeenLastCalledWith({
      mediaTypes: ['images', 'videos'],
      allowsMultipleSelection: true,
      selectionLimit: 3,
      quality: 0.8,
      exif: false,
      videoExportPreset: 7,
    });
  });
});

describe('what is really sent', () => {
  const picks = (...assets: object[]) =>
    jest.mocked(launchImageLibraryAsync).mockResolvedValue({ canceled: false, assets } as never);
  const original = { ...photo, type: 'image', fileSize: 12_000_000 };

  beforeEach(() => jest.mocked(sizeOfFile).mockReturnValue(3_000_000));
  afterEach(() => jest.restoreAllMocks());

  it('on Android, sends the size and type of the smaller copy, not of the original', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    picks({ ...original, uri: 'file:///cache/a.jpeg', mimeType: 'image/heic' });
    expect(await pickPhoto()).toMatchObject({
      ok: true,
      photo: { mimeType: 'image/jpeg', bytes: 3_000_000 },
    });

    picks({ ...original, uri: 'file:///cache/b.png', mimeType: 'image/png' });
    expect(await pickMedia(1)).toMatchObject([
      { ok: true, media: { kind: 'photo', mimeType: 'image/png', bytes: 3_000_000 } },
    ]);
  });

  it('on Android, still refuses a copy that is over the limit', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.mocked(sizeOfFile).mockReturnValue(MAX_PHOTO_BYTES + 1);
    picks({ ...original, mimeType: 'image/jpeg' });
    expect(await pickPhoto()).toEqual({ ok: false, problem: 'tooLarge' });
  });

  it('keeps what the phone says for a video on Android and for any photo on iPhone', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    picks({ ...photo, type: 'video', mimeType: 'video/mp4', fileSize: 5_000_000 });
    expect(await pickMedia(1)).toMatchObject([{ media: { bytes: 5_000_000 } }]);

    jest.replaceProperty(Platform, 'OS', 'ios');
    picks({ ...original, mimeType: 'image/heic', fileSize: 2_000_000 });
    expect(await pickPhoto()).toMatchObject({
      photo: { mimeType: 'image/heic', bytes: 2_000_000 },
    });
  });
});
