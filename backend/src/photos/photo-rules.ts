import { MEDIA_TYPES } from '../updates/media-rules.js';

// Decision 0089: a horse and a member each hold one photo, kept in a folder named after them.
// The public team and wins (decision 0063) keep theirs under content/, and only the system admin may change them.
export type PhotoFolder =
  | 'horses'
  | 'profiles'
  | 'content-trainers'
  | 'content-wins'
  | 'content-wins-news';

const FOLDER_PATH: Record<PhotoFolder, string> = {
  horses: 'horses',
  profiles: 'profiles',
  'content-trainers': 'content/trainers',
  'content-wins': 'content/wins',
  'content-wins-news': 'content/wins-news',
};

// Photos only: the same types and size limit as an update's photos, never a video.
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/heic'] as const;
export type PhotoContentType = (typeof PHOTO_TYPES)[number];

export const photoMaxBytes = (type: PhotoContentType) =>
  MEDIA_TYPES[type].maxBytes;

export const photoKeyPrefix = (folder: PhotoFolder, ownerId: string) =>
  `${FOLDER_PATH[folder]}/${ownerId}/`;

export const PHOTO_KEY =
  /^(horses|profiles|content\/trainers|content\/wins|content\/wins-news)\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|heic)$/;

// The type is read from the ending of the key we made, never from what the app says.
export function photoTypeOfKey(key: string): PhotoContentType | undefined {
  const ext = key.slice(key.lastIndexOf('.') + 1);
  return PHOTO_TYPES.find((type) => MEDIA_TYPES[type].ext === ext);
}
