import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { duringSystemPrompt } from '@/lib/system-prompt';
import { sizeOfFile } from '@/lib/upload-file';

/** The largest photo a member may choose: 10 MB, the same limit our server will check. */
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/heic', 'image/heif'];

// Our server names HEIC "image/heic"; the phone may say "image/heif".
const typeOf = (mimeType?: string) => mimeType?.toLowerCase().replace('heif', 'heic');

/** A chosen photo: where it is, its shape, and (when the phone says) its type and size, which sending needs. */
export type PickedPhoto = {
  uri: string;
  width: number;
  height: number;
  mimeType?: string;
  bytes?: number;
};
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
  return {
    ok: true,
    photo: {
      uri: asset.uri,
      width: asset.width,
      height: asset.height,
      mimeType: typeOf(asset.mimeType),
      bytes: asset.fileSize,
    },
  };
}

/**
 * Android saves a smaller copy but still reports the original's size and type, and storage refuses
 * any other size. The copy is a PNG when the original was one, and a JPEG for every other photo.
 */
function asSaved<T extends PickerAsset>(photo: T): T {
  if (Platform.OS !== 'android') return photo;
  const mimeType = photo.uri.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
  return { ...photo, mimeType, fileSize: sizeOfFile(photo.uri) };
}

const openPicker = (options: ImagePicker.ImagePickerOptions) =>
  duringSystemPrompt(() => ImagePicker.launchImageLibraryAsync(options));

/**
 * Opens the phone's own photo picker and gives nothing when they cancel; the app sees only the
 * chosen photo. There is no crop step because it would open the slow old picker on iPhone.
 */
export async function pickPhoto(): Promise<PhotoCheck | undefined> {
  const result = await openPicker({
    mediaTypes: ['images'],
    quality: 0.8,
    // The place where it was taken is never read here; `uploadFile` takes it out of the file before it is sent.
    exif: false,
  });
  const asset = result.canceled ? undefined : result.assets[0];
  return asset ? checkPhoto(asSaved(asset)) : undefined;
}

/** The largest video a member may choose for now: 100 MB. The server will set the final limit. */
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
const VIDEO_TYPES = ['video/mp4', 'video/quicktime'];

/** A chosen file with what posting needs: its type, its size when the phone knows it, and a video's length. */
export type PickedMedia = PickedPhoto & {
  kind: 'photo' | 'video';
  mimeType?: string;
  bytes?: number;
  seconds?: number;
};
type MediaProblem = 'photoTooLarge' | 'tooLarge' | 'wrongType';
export type MediaCheck = { ok: true; media: PickedMedia } | { ok: false; problem: MediaProblem };

type MediaAsset = PickerAsset & Pick<ImagePicker.ImagePickerAsset, 'type' | 'duration'>;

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
    const seconds = asset.duration ? Math.max(1, Math.round(asset.duration / 1000)) : undefined;
    const bytes = asset.fileSize;
    return {
      ok: true,
      media: {
        uri,
        width,
        height,
        kind: 'video',
        mimeType: typeOf(asset.mimeType),
        bytes,
        seconds,
      },
    };
  }
  const photo = checkPhoto(asset);
  if (photo.ok) {
    return { ok: true, media: { ...photo.photo, kind: 'photo' as const } };
  }
  return { ok: false, problem: photo.problem === 'tooLarge' ? 'photoTooLarge' : 'wrongType' };
}

/** Opens the phone's picker for up to `limit` photos or videos. Gives nothing when cancelled. */
export async function pickMedia(limit: number): Promise<MediaCheck[] | undefined> {
  const result = await openPicker({
    mediaTypes: ['images', 'videos'],
    allowsMultipleSelection: true,
    exif: false,
    selectionLimit: limit,
    // Smaller files, same look: photos at 80 % quality, videos at most Full HD (iPhone only; Android keeps its own).
    quality: 0.8,
    videoExportPreset: ImagePicker.VideoExportPreset.H264_1920x1080,
  });
  if (result.canceled) return undefined;
  return result.assets.map((asset) => checkMedia(asset.type === 'video' ? asset : asSaved(asset)));
}

/** Adds new choices to the update's media: the same file twice is kept once, and no more than `max`. */
export function mergeMedia<T extends { uri?: string }>(
  current: readonly T[],
  added: readonly T[],
  max: number,
): T[] {
  const seen = new Set(current.map((item) => item.uri));
  const fresh = added.filter((item) => !seen.has(item.uri) && seen.add(item.uri));
  return [...current, ...fresh].slice(0, max);
}
