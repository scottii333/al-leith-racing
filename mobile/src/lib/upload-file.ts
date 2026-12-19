import { File, UploadType } from 'expo-file-system';

import type { UploadLink } from '@/lib/api/post-update';

/** The size of a file on this phone, or nothing when it cannot be read. */
export function sizeOfFile(uri: string): number | undefined {
  try {
    return new File(uri).size ?? undefined;
  } catch {
    return undefined;
  }
}

/**
 * Sends one file to the place our server signed, straight from the phone's storage so a long video
 * never sits in memory. True only when storage answers with a success.
 */
export async function uploadFile(uri: string, link: UploadLink): Promise<boolean> {
  try {
    const result = await new File(uri).upload(link.uploadUrl, {
      httpMethod: 'PUT',
      uploadType: UploadType.BINARY_CONTENT,
      headers: link.headers,
    });
    return result.status >= 200 && result.status < 300;
  } catch {
    return false;
  }
}
