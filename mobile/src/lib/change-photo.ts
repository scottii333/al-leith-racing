import { useQueryClient } from '@tanstack/react-query';

import type { ApiAnswer, ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import {
  attachPhoto,
  deletePhoto,
  PHOTO_MAX_BYTES,
  type PhotoOwner,
  type PhotoType,
  requestPhotoLink,
} from '@/lib/api/photo';
import type { UploadLink } from '@/lib/api/post-update';
import type { SaveProblem } from '@/lib/api/save-problem';
import { sessionFromProfile } from '@/lib/auth/profile';
import type { PickedPhoto } from '@/lib/pick-photo';
import { getSession, updateSession } from '@/lib/session';
import { sizeOfFile, uploadFile } from '@/lib/upload-file';

/** What a person chose for a photo: send this one, or take the photo away. */
export type PhotoChange = { kind: 'set'; photo: PickedPhoto } | { kind: 'remove' };

/** How it ended: kept (with our server's answer), removed, the file did not arrive, or our server's problem. */
export type PhotoResult = { saved: unknown } | 'removed' | 'upload-failed' | SaveProblem;

export type PhotoParts = {
  call: (path: string, request?: ApiRequest) => Promise<ApiAnswer>;
  upload: (uri: string, link: UploadLink) => Promise<boolean>;
  sizeOf: (uri: string) => number | undefined;
};

const ENDINGS: Record<string, PhotoType> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  heic: 'image/heic',
};
const TYPES = new Set<string>(Object.values(ENDINGS));

/** The photo's type from what the phone said, or else from the ending of its name; nothing for any other file. */
export function photoTypeOf(photo: Pick<PickedPhoto, 'mimeType' | 'uri'>): PhotoType | undefined {
  if (photo.mimeType && TYPES.has(photo.mimeType)) return photo.mimeType as PhotoType;
  const ending = photo.uri.split('?')[0]?.split('.').pop()?.toLowerCase();
  return ending ? ENDINGS[ending] : undefined;
}

/** Sends one photo in order: a link from our server, the file straight to storage, then the key. */
async function sendPhoto(owner: PhotoOwner, photo: PickedPhoto, parts: PhotoParts) {
  const type = photoTypeOf(photo);
  const bytes = photo.bytes ?? parts.sizeOf(photo.uri);
  if (!type || !bytes || bytes > PHOTO_MAX_BYTES) return 'upload-failed';
  const link = await requestPhotoLink(owner, type, bytes, parts.call);
  if (typeof link === 'string') return link;
  if (!(await parts.upload(photo.uri, link))) return 'upload-failed';
  return attachPhoto(owner, link.key, parts.call);
}

/**
 * Sets, replaces or removes one photo (a horse's, or the signed-in person's own). The photo is only
 * attached once its file reached storage, so a photo is never left half set.
 */
export async function changePhoto(
  owner: PhotoOwner,
  change: PhotoChange,
  parts: PhotoParts = { call: callApi, upload: uploadFile, sizeOf: sizeOfFile },
): Promise<PhotoResult> {
  if (change.kind === 'remove') return deletePhoto(owner, parts.call);
  const sent = await sendPhoto(owner, change.photo, parts);
  return typeof sent === 'string' ? sent : { saved: sent.data };
}

/** The saved lists that draw a person's photo, asked again after their own changes. */
export const LISTS_WITH_PEOPLE = [
  'updates',
  'horses',
  'trainer-accounts',
  'members',
  'update-comments',
  'update-likers',
  'update-views',
  'notifications',
] as const;

/** True when the photo was kept or removed, false when the file did not arrive or our server said no. */
export const photoDone = (result: PhotoResult): boolean =>
  typeof result !== 'string' || result === 'removed';

/**
 * Sends the photo a form holds once its horse is saved, and says how it ended. Nothing when there was
 * none to send; without the new horse's id the photo cannot go anywhere, so it did not arrive.
 */
export async function sendChosenPhoto(
  choice: PhotoChange | undefined,
  horseId: string | undefined,
  change: (id: string, change: PhotoChange) => Promise<PhotoResult>,
): Promise<PhotoResult | undefined> {
  if (!choice) return undefined;
  return horseId ? change(horseId, choice) : 'upload-failed';
}

/** Sets, replaces or removes a horse's photo, then asks the horses again so its card shows it. */
export function useChangeHorsePhoto() {
  const client = useQueryClient();
  return async (horseId: string, change: PhotoChange): Promise<PhotoResult> => {
    const result = await changePhoto({ kind: 'horse', id: horseId }, change);
    if (photoDone(result)) {
      await client.invalidateQueries({ queryKey: ['horses'] });
    }
    return result;
  };
}

/** The photo link in our server's `GET /me` answer, or nothing after a removal or an answer we cannot use. */
export function ownPhotoAfter(result: PhotoResult): string | undefined {
  if (typeof result === 'string') return undefined;
  const profile = sessionFromProfile(result.saved);
  return profile.kind === 'member' ? profile.session.photoUrl : undefined;
}

/**
 * Changes the signed-in person's own photo, then shows it at once in the account and asks every list
 * that draws people again. Other people see it when their own lists next load.
 */
export function useChangeOwnPhoto() {
  const client = useQueryClient();
  return async (change: PhotoChange): Promise<PhotoResult> => {
    const result = await changePhoto({ kind: 'me' }, change);
    if (photoDone(result)) {
      if (getSession()) updateSession({ photoUrl: ownPhotoAfter(result) });
      LISTS_WITH_PEOPLE.forEach((list) => void client.invalidateQueries({ queryKey: [list] }));
    }
    return result;
  };
}
