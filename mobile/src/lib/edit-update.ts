import { useQueryClient } from '@tanstack/react-query';

import { type EditedFile, saveUpdateEdit, type UpdateEdit } from '@/lib/api/edit-update';
import { callApi } from '@/lib/api/our-api';
import type { SaveProblem } from '@/lib/api/save-problem';
import type { ServerUpdate } from '@/lib/api/updates';
import type { Feeling } from '@/lib/data/update-feelings';
import type { PickedMedia } from '@/lib/pick-photo';
import { type Parts, sendFile } from '@/lib/post-update';
import { sizeOfFile, uploadFile } from '@/lib/upload-file';

/** A file the update already holds, as the edit screen shows it. */
export type KeptMedia = {
  id: string;
  kind: 'photo' | 'video';
  /** Nothing when our server could not give a link: the file cannot be shown, but it stays. */
  uri?: string;
  poster?: string;
  seconds?: number;
};

/** A file on the edit screen: one the update already holds, or one just chosen on the phone. */
export type EditMedia = KeptMedia | PickedMedia;

/** True for a file the update already holds; a chosen one has no id yet. */
export function isKept(item: EditMedia): item is KeptMedia {
  return 'id' in item;
}

/** The files an edit starts from: all of them, because our server takes away any file the edit leaves out. */
export function heldMedia(update: ServerUpdate): KeptMedia[] {
  return update.media.map(({ id, kind, url, posterUrl, seconds }) => ({
    id,
    kind,
    uri: url,
    poster: posterUrl,
    seconds,
  }));
}

/** True while a file in the row has no link; the screen then says that it stays in the update. */
export function someNotLoaded(media: readonly EditMedia[]): boolean {
  return media.some((item) => !item.uri);
}

/** What the trainer chose, before any new file is sent. */
export type EditDraft = {
  media: readonly EditMedia[];
  horseId?: string;
  feeling?: Feeling;
  description?: string;
};

/** How saving ended: kept, a file did not reach storage, or the problem our server gave. */
export type EditResult = 'saved' | 'upload-failed' | SaveProblem;

/**
 * Saves an edit in order: each new file gets its link and is sent, then the whole update is
 * saved with the old files by id and the new ones by the names our server gave. Nothing is
 * changed unless every new file arrived.
 */
export async function editUpdate(
  id: string,
  draft: EditDraft,
  parts: Parts = { call: callApi, upload: uploadFile, sizeOf: sizeOfFile },
): Promise<EditResult> {
  const media: EditedFile[] = [];
  for (const item of draft.media) {
    const sent = isKept(item) ? { id: item.id } : await sendFile(item, parts);
    if (typeof sent === 'string') return sent;
    media.push(sent);
  }
  const edit: UpdateEdit = {
    horseId: draft.horseId ?? null,
    feeling: draft.feeling ?? null,
    description: draft.description ?? null,
    media,
  };
  return saveUpdateEdit(id, edit, parts.call);
}

/** Saves the edit, then asks the lists again so the card shows it as our server keeps it. */
export function useEditUpdateAndRefresh() {
  const client = useQueryClient();
  return async (id: string, draft: EditDraft): Promise<EditResult> => {
    const result = await editUpdate(id, draft);
    if (result === 'saved') void client.invalidateQueries({ queryKey: ['updates'] });
    return result;
  };
}
