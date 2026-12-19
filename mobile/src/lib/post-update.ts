import { useQueryClient } from '@tanstack/react-query';

import { callApi } from '@/lib/api/our-api';
import {
  createUpdate,
  requestUploadLink,
  type NewUpdate,
  type UploadLink,
  type UploadType,
} from '@/lib/api/post-update';
import type { SaveProblem } from '@/lib/api/save-problem';
import type { PickedMedia } from '@/lib/pick-photo';
import { sizeOfFile, uploadFile } from '@/lib/upload-file';

/** What the member chose, before any file is sent. */
export type Draft = Omit<NewUpdate, 'media'> & { media: readonly PickedMedia[] };

/** How posting ended: made, a file did not reach storage, or the problem our server gave. */
export type PostResult = { posted: string } | 'upload-failed' | SaveProblem;

export type Parts = {
  call: typeof callApi;
  upload: (uri: string, link: UploadLink) => Promise<boolean>;
  sizeOf: (uri: string) => number | undefined;
};

const ENDINGS: Record<string, UploadType> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  heic: 'image/heic',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
};
const TYPES = new Set<string>(Object.values(ENDINGS));

/** The file's type from what the phone said, or else from the ending of its name. */
export function uploadTypeOf(media: Pick<PickedMedia, 'mimeType' | 'uri'>): UploadType | undefined {
  if (media.mimeType && TYPES.has(media.mimeType)) return media.mimeType as UploadType;
  const ending = media.uri.split('?')[0]?.split('.').pop()?.toLowerCase();
  return ending ? ENDINGS[ending] : undefined;
}

type Sent = NewUpdate['media'][number] | Exclude<PostResult, { posted: string }>;

/** Gets a link for one file and sends it; gives the name our server made, or why it failed. */
export async function sendFile(media: PickedMedia, parts: Parts): Promise<Sent> {
  const type = uploadTypeOf(media);
  const bytes = media.bytes ?? parts.sizeOf(media.uri);
  if (!type || !bytes) return 'upload-failed';
  const link = await requestUploadLink(type, bytes, parts.call);
  if (typeof link === 'string') return link;
  if (!(await parts.upload(media.uri, link))) return 'upload-failed';
  return media.kind === 'video' && media.seconds
    ? { key: link.key, seconds: media.seconds }
    : { key: link.key };
}

/**
 * Posts an update in order: each file gets its link and is sent, then the update is made from the
 * names our server gave. Nothing is made unless every file arrived, so an update never lacks a file.
 */
export async function postUpdate(
  draft: Draft,
  parts: Parts = { call: callApi, upload: uploadFile, sizeOf: sizeOfFile },
): Promise<PostResult> {
  const files: NewUpdate['media'] = [];
  for (const media of draft.media) {
    const sent = await sendFile(media, parts);
    if (typeof sent === 'string') return sent;
    files.push(sent);
  }
  const { media: _chosen, ...rest } = draft;
  const made = await createUpdate({ ...rest, media: files }, parts.call);
  return typeof made === 'string' ? made : { posted: made.id };
}

/** Posts the update, then asks the lists again so the new update shows as our server keeps it. */
export function usePostUpdateAndRefresh() {
  const client = useQueryClient();
  return async (draft: Draft): Promise<PostResult> => {
    const result = await postUpdate(draft);
    if (typeof result !== 'string') void client.invalidateQueries({ queryKey: ['updates'] });
    return result;
  };
}
