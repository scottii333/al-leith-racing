// What an update may hold (decision 0085). The app checks the same limits so a trainer hears about a problem at once.
export const MEDIA_MAX = 5;
export const DESCRIPTION_MAX = 2200;
export const FEELINGS = [
  'happy',
  'excited',
  'proud',
  'thankful',
  'hopeful',
  'calm',
  'worried',
  'sad',
] as const;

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
export type MediaKind = (typeof MEDIA_TYPES)[MediaContentType]['kind'];

export const CONTENT_TYPES = Object.keys(MEDIA_TYPES) as [
  MediaContentType,
  ...MediaContentType[],
];

// Every file lives under its trainer, so one trainer can never name another's file.
export const mediaKeyPrefix = (trainerId: string) => `updates/${trainerId}/`;

const KEY = /^updates\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|heic|mp4|mov)$/;

export function isMediaKey(key: string): boolean {
  return KEY.test(key);
}

// The type is read from the ending of the key we made, never from what the app says.
export function contentTypeOfKey(key: string): MediaContentType | undefined {
  const ext = key.slice(key.lastIndexOf('.') + 1);
  return CONTENT_TYPES.find((type) => MEDIA_TYPES[type].ext === ext);
}
