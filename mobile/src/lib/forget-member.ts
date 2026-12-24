import { Directory, Paths } from 'expo-file-system';
import { Image } from 'expo-image';
import { dismissAllNotificationsAsync } from 'expo-notifications';
import Storage from 'expo-sqlite/kv-store';

import { nobodyIsSignedIn } from '@/lib/auth';
import { getSession } from '@/lib/session';

/** Says that a member was signed in, so this phone may hold copies of members' things. */
const MAY_HOLD = 'member.may-have-left-copies';

/** Kept in storage, so a sign-in that ended while the app was closed is cleaned up at the next start. */
function noteMember(): void {
  try {
    Storage.setItemSync(MAY_HOLD, 'yes');
  } catch {
    // Without the mark the copies stay until the phone clears them itself, as before.
  }
}

function mayHoldCopies(): boolean {
  try {
    return Storage.getItemSync(MAY_HOLD) !== null;
  } catch {
    // An unreadable mark counts as "yes": the public photos only load once more.
    return true;
  }
}

/** Removes the photos and videos picked for an update; the phone's own photo library is not touched. */
async function deletePickedFiles(): Promise<void> {
  const picked = new Directory(Paths.cache, 'ImagePicker');
  if (picked.exists) picked.delete();
}

/** Android says "no" instead of failing when its screen is gone, so that counts as a failure here. */
async function emptied(clearing: Promise<boolean>): Promise<void> {
  if (!(await clearing)) throw new Error('not emptied');
}

/** Removes what a member's use left on this phone. One part that fails never stops the others. */
async function forgetMember(): Promise<void> {
  if (!mayHoldCopies()) return;
  const parts = await Promise.allSettled([
    deletePickedFiles(),
    emptied(Image.clearMemoryCache()),
    emptied(Image.clearDiskCache()),
    dismissAllNotificationsAsync(),
  ]);
  // The mark stays after a failure (the next start tries again) and for someone who signed in meanwhile.
  if (parts.some((part) => part.status === 'rejected') || getSession()) return;
  try {
    Storage.removeItemSync(MAY_HOLD);
  } catch {
    // The next start only cleans once more.
  }
}

/** Members' things leave this phone with the member: at sign-out, or at the next start if it was closed. */
export async function followSignIn(ready: boolean, signedIn: boolean): Promise<void> {
  if (signedIn) return noteMember();
  // No session also happens offline or behind Face ID, where the member is still signed in.
  if (ready && (await nobodyIsSignedIn())) await forgetMember();
}
