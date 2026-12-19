import * as ImagePicker from 'expo-image-picker';

/** The largest photo a member may choose: 10 MB, the same limit our server will check. */
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/heic', 'image/heif'];

export type PickedPhoto = { uri: string; width: number; height: number };
export type PhotoCheck =
  { ok: true; photo: PickedPhoto } | { ok: false; problem: 'tooLarge' | 'wrongType' };

type PickerAsset = Pick<
  ImagePicker.ImagePickerAsset,
  'uri' | 'width' | 'height' | 'fileSize' | 'mimeType'
>;

/**
 * Checks a chosen photo before it is shown or sent. The server checks again, because the app
 * is never trusted; this only gives the member a clear message straight away.
 */
export function checkPhoto(asset: PickerAsset): PhotoCheck {
  if (asset.mimeType && !ALLOWED_TYPES.includes(asset.mimeType.toLowerCase())) {
    return { ok: false, problem: 'wrongType' };
  }
  if (asset.fileSize !== undefined && asset.fileSize > MAX_PHOTO_BYTES) {
    return { ok: false, problem: 'tooLarge' };
  }
  return { ok: true, photo: { uri: asset.uri, width: asset.width, height: asset.height } };
}

/**
 * Opens the phone's own photo picker, cropped to the given shape, and gives nothing when they
 * cancel. It reads only the photo the member picks, so the app never sees the rest of their
 * library.
 */
export async function pickPhoto(aspect: [number, number]): Promise<PhotoCheck | undefined> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect,
    quality: 0.8,
  });
  const asset = result.canceled ? undefined : result.assets[0];
  return asset ? checkPhoto(asset) : undefined;
}

/** The largest video a member may choose for now: 100 MB. The server will set the final limit. */
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
const VIDEO_TYPES = ['video/mp4', 'video/quicktime'];

export type PickedMedia = PickedPhoto & { kind: 'photo' | 'video' };
export type MediaProblem = 'photoTooLarge' | 'tooLarge' | 'wrongType';
export type MediaCheck = { ok: true; media: PickedMedia } | { ok: false; problem: MediaProblem };

type MediaAsset = PickerAsset & Pick<ImagePicker.ImagePickerAsset, 'type'>;

/** Checks one chosen photo or video for an update (rule R4): type first, then size. */
export function checkMedia(asset: MediaAsset): MediaCheck {
  const { uri, width, height } = asset;
  if (asset.type === 'video') {
    if (asset.mimeType && !VIDEO_TYPES.includes(asset.mimeType.toLowerCase())) {
      return { ok: false, problem: 'wrongType' };
    }
    if (asset.fileSize !== undefined && asset.fileSize > MAX_VIDEO_BYTES) {
      return { ok: false, problem: 'tooLarge' };
    }
    return { ok: true, media: { uri, width, height, kind: 'video' } };
  }
  const photo = checkPhoto(asset);
  if (photo.ok) return { ok: true, media: { ...photo.photo, kind: 'photo' } };
  return { ok: false, problem: photo.problem === 'tooLarge' ? 'photoTooLarge' : 'wrongType' };
}

/** Opens the phone's picker for up to `limit` photos or videos. Gives nothing when cancelled. */
export async function pickMedia(limit: number): Promise<MediaCheck[] | undefined> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images', 'videos'],
    allowsMultipleSelection: true,
    selectionLimit: limit,
    quality: 0.8,
  });
  return result.canceled ? undefined : result.assets.map(checkMedia);
}

/** Adds new choices to the update's media: the same file twice is kept once, and no more than `max`. */
export function mergeMedia(
  current: readonly PickedMedia[],
  added: readonly PickedMedia[],
  max: number,
): PickedMedia[] {
  const seen = new Set(current.map((item) => item.uri));
  const fresh = added.filter((item) => !seen.has(item.uri) && seen.add(item.uri));
  return [...current, ...fresh].slice(0, max);
}
