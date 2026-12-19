import type { ImageSource } from 'expo-image';

import { SEED_TRAINER_PHOTOS, SEED_WIN_PHOTOS } from '@/lib/content/seed-photos';
import type { ContentTrainer, ContentWin } from '@/lib/content/types';
import { photoCacheKey } from '@/lib/photo-url';

/** A picture from our server's 1-hour link, saved under its name without the signature (R29). */
const fromServer = (link: string): ImageSource => ({ uri: link, cacheKey: photoCacheKey(link) });

/** The trainer's portrait: the server's picture, else the one bundled in the app, else nothing. */
export function trainerPhoto(trainer: ContentTrainer): ImageSource | undefined {
  return trainer.photoUrl ? fromServer(trainer.photoUrl) : SEED_TRAINER_PHOTOS[trainer.slug]?.photo;
}

/** A small picture for avatars; the server's one is sized by the screen. */
export function trainerThumb(trainer: ContentTrainer): ImageSource | undefined {
  if (trainer.photoUrl) return fromServer(trainer.photoUrl);
  const seed = SEED_TRAINER_PHOTOS[trainer.slug];
  return seed?.thumb ?? seed?.photo;
}

export function winPhoto(win: ContentWin): ImageSource | undefined {
  return win.photoUrl ? fromServer(win.photoUrl) : SEED_WIN_PHOTOS[win.slug]?.photo;
}

/** A small picture for list rows; the server's one is sized by the screen. */
export function winThumb(win: ContentWin): ImageSource | undefined {
  if (win.photoUrl) return fromServer(win.photoUrl);
  const seed = SEED_WIN_PHOTOS[win.slug];
  return seed?.thumb ?? seed?.photo;
}

/** The race report's own picture, when the win has a second one. */
export function winSecondPhoto(win: ContentWin): ImageSource | undefined {
  return win.newsPhotoUrl ? fromServer(win.newsPhotoUrl) : SEED_WIN_PHOTOS[win.slug]?.newsPhoto;
}

/** The race report's picture: the second one when the win has it, else the main one. */
export function winNewsPhoto(win: ContentWin): ImageSource | undefined {
  return winSecondPhoto(win) ?? winPhoto(win);
}
