import { File, FileMode, UploadType } from 'expo-file-system';

import type { UploadLink } from '@/lib/api/post-update';
import { removePlace } from '@/lib/place/remove-place';

/** The size of a file on this phone, or nothing when it cannot be read. */
export function sizeOfFile(uri: string): number | undefined {
  try {
    return new File(uri).size ?? undefined;
  } catch {
    return undefined;
  }
}

/**
 * Takes the place where it was taken out of the picker's copy; the member's own photo is never touched.
 * False when the file is of a kind the app does not know.
 */
function withoutPlace(file: File): boolean {
  const open = file.open(FileMode.ReadWrite);
  try {
    return removePlace({
      size: open.size ?? 0,
      read: (at, length) => {
        open.offset = at;
        return open.readBytesSync(length);
      },
      write: (at, bytes) => {
        open.offset = at;
        open.writeBytesSync(bytes);
      },
    });
  } finally {
    open.close();
  }
}

/**
 * Storage's answer when it already has the file of this link. The phone itself sends again when the
 * connection drops before the answer, so it means our file arrived.
 */
const ALREADY_THERE = 412;
/** Storage's answer when something else happened to the same name at that moment; it asks for the file again. */
const SEND_AGAIN = 409;

const arrived = (status: number) => (status >= 200 && status < 300) || status === ALREADY_THERE;

/**
 * Sends one file to the place our server signed, straight from the phone's storage so a long video
 * never sits in memory. True only when storage holds the file.
 */
export async function uploadFile(uri: string, link: UploadLink): Promise<boolean> {
  try {
    const file = new File(uri);
    // Every file leaves the app here, so this one line covers all photos and videos.
    if (!withoutPlace(file)) return false;
    const send = async () => {
      const { status } = await file.upload(link.uploadUrl, {
        httpMethod: 'PUT',
        uploadType: UploadType.BINARY_CONTENT,
        headers: link.headers,
      });
      return status;
    };
    const first = await send();
    return arrived(first === SEND_AGAIN ? await send() : first);
  } catch {
    return false;
  }
}
