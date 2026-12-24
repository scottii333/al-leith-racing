const MB = 1024 * 1024;

// The only file types we take, each with its ending in storage and its size limit.
export const MEDIA_TYPES = {
  'image/jpeg': { kind: 'photo', ext: 'jpg', maxBytes: 10 * MB },
  'image/png': { kind: 'photo', ext: 'png', maxBytes: 10 * MB },
  'image/heic': { kind: 'photo', ext: 'heic', maxBytes: 10 * MB },
  'video/mp4': { kind: 'video', ext: 'mp4', maxBytes: 100 * MB },
  'video/quicktime': { kind: 'video', ext: 'mov', maxBytes: 100 * MB },
} as const;

export type MediaContentType = keyof typeof MEDIA_TYPES;

export const CONTENT_TYPES = Object.keys(MEDIA_TYPES) as [
  MediaContentType,
  ...MediaContentType[],
];

// The type is read from the ending of the key we made, never from what the app says.
export function contentTypeOfKey(key: string): MediaContentType | undefined {
  const ext = key.slice(key.lastIndexOf('.') + 1);
  return CONTENT_TYPES.find((type) => MEDIA_TYPES[type].ext === ext);
}
