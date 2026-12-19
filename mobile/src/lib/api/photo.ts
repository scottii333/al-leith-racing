import type { ApiAnswer, ApiRequest } from '@/lib/api/client';
import { readUploadLink, type UploadLink } from '@/lib/api/post-update';
import { saveProblemFor, type SaveProblem } from '@/lib/api/save-problem';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/**
 * Whose photo it is: one horse (only the trainer who added it), the signed-in person's own, a Team
 * trainer's public photo, or one of a public win's two photos (only the system admin, in Content).
 */
export type PhotoOwner =
  | { kind: 'horse'; id: string }
  | { kind: 'me' }
  | { kind: 'content-trainer'; id: string }
  | { kind: 'content-win'; id: string; slot: 'photo' | 'news-photo' };

/** The photo types our server takes. */
export type PhotoType = 'image/jpeg' | 'image/png' | 'image/heic';

/** The largest photo our server takes, the same limit the picker checks first. */
export const PHOTO_MAX_BYTES = 10 * 1024 * 1024;

const PHOTO_PATHS = {
  me: () => '/me/photo',
  horse: (id: string) => `/horses/${encodeURIComponent(id)}/photo`,
  'content-trainer': (id: string) => `/admin/content/trainers/${encodeURIComponent(id)}/photo`,
};

function photoPath(owner: PhotoOwner): string {
  if (owner.kind === 'me') return PHOTO_PATHS.me();
  if (owner.kind === 'content-win') {
    return `/admin/content/wins/${encodeURIComponent(owner.id)}/${owner.slot}`;
  }
  return PHOTO_PATHS[owner.kind](owner.id);
}

/** Asks our server for a place to send one photo; its type and size are checked there again. */
export async function requestPhotoLink(
  owner: PhotoOwner,
  contentType: PhotoType,
  bytes: number,
  call: Call,
): Promise<UploadLink | SaveProblem> {
  const answer = await call(`${photoPath(owner)}/upload`, { post: { contentType, bytes } });
  if (!answer.ok) return saveProblemFor(answer.problem);
  return readUploadLink(answer.data) ?? 'unavailable';
}

/**
 * Tells our server which sent file is the photo. A refusal here most often means the file never
 * reached storage, so it is told to the person as a photo that did not arrive.
 */
export async function attachPhoto(
  owner: PhotoOwner,
  key: string,
  call: Call,
): Promise<{ data: unknown } | 'upload-failed' | SaveProblem> {
  const answer = await call(photoPath(owner), { put: { key } });
  if (answer.ok) return { data: answer.data };
  const problem = saveProblemFor(answer.problem);
  return problem === 'refused' ? 'upload-failed' : problem;
}

/** Takes the photo away; nothing is left to show but the logo. */
export async function deletePhoto(owner: PhotoOwner, call: Call): Promise<'removed' | SaveProblem> {
  const answer = await call(photoPath(owner), { remove: true });
  return answer.ok ? 'removed' : saveProblemFor(answer.problem);
}
