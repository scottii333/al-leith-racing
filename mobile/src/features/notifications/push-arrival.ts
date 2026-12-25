import { openTappedPage } from '@/features/launch/tapped-page';
import { refreshNotices } from '@/lib/api/notifications-unread';
import { serverData } from '@/lib/api/server-data';
import { refreshContent } from '@/lib/content/use-content';

/**
 * A push says our server has something new: the bell's number, the list and the public wins are
 * asked again, so no screen says less than the banner did.
 */
export function refreshAfterPush(): void {
  void refreshNotices(serverData);
  void refreshContent();
}

/** A tapped push may be about something newer than this phone's copy, such as a win just added. */
export function openFromPush(path: string): void {
  refreshAfterPush();
  openTappedPage(path);
}
