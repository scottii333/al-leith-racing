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
 * Opens the phone's own photo picker, cropped to the given shape. It reads only the photo the
 * member picks, so the app never sees the rest of their library. Gives nothing when they cancel.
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
