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

// Every file lives under its trainer, so one trainer can never name another's file.
export const mediaKeyPrefix = (trainerId: string) => `updates/${trainerId}/`;

const KEY = /^updates\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|heic|mp4|mov)$/;

export function isMediaKey(key: string): boolean {
  return KEY.test(key);
}
