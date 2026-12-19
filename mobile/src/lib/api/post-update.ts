import type { ApiAnswer, ApiRequest } from '@/lib/api/client';
import { record, text, uuid } from '@/lib/api/read';
import { saveProblemFor, type SaveProblem } from '@/lib/api/save-problem';
import type { Feeling } from '@/lib/data/update-feelings';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/** The file types our server takes (decision 0085). */
export type UploadType =
  'image/jpeg' | 'image/png' | 'image/heic' | 'video/mp4' | 'video/quicktime';

/** One short-lived place to send one file: the exact address and headers our server signed. */
export type UploadLink = { key: string; uploadUrl: string; headers: Record<string, string> };

/** The link from our server's answer, or nothing when its shape is wrong or its address is not https. */
export function readUploadLink(data: unknown): UploadLink | undefined {
  const row = record(data);
  const key = text(row?.key);
  const uploadUrl = text(row?.uploadUrl);
  const headers = record(row?.headers);
  if (!key || !uploadUrl?.startsWith('https://') || !headers) return undefined;
  const entries = Object.entries(headers);
  if (entries.some(([, value]) => typeof value !== 'string')) return undefined;
  return { key, uploadUrl, headers: Object.fromEntries(entries) as Record<string, string> };
}

/** Asks our server for a place to send one file of this type and size. */
export async function requestUploadLink(
  contentType: UploadType,
  bytes: number,
  call: Call,
): Promise<UploadLink | SaveProblem> {
  const answer = await call('/updates/uploads', { post: { contentType, bytes } });
  if (!answer.ok) return saveProblemFor(answer.problem);
  return readUploadLink(answer.data) ?? 'unavailable';
}

/** Everything one new update holds, once its files are uploaded. */
export type NewUpdate = {
  media: { key: string; seconds?: number }[];
  horseId?: string;
  feeling?: Feeling;
  description?: string;
  /** One id for one send: our server saves a repeated send once. */
  clientId?: string;
};

/** Makes the update. Our server checks each file in storage again, so a file that never arrived is refused. */
export async function createUpdate(
  update: NewUpdate,
  call: Call,
): Promise<{ id: string } | SaveProblem> {
  const answer = await call('/updates', { post: update });
  if (!answer.ok) return saveProblemFor(answer.problem);
  const id = uuid(record(answer.data)?.id);
  // The update is kept even when its answer is odd; a later refresh shows it.
  return id ? { id } : 'unavailable';
}
