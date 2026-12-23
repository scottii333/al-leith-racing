import type { Href, NativeIntent } from 'expo-router';

import { holdPage, pageOfLink } from '@/features/launch/held-page';
import { linkInTab } from '@/features/launch/link-tab';
import { mustWaitForUnlock } from '@/features/launch/relock';

/**
 * Every link that opens the app (a notification, the website, another app) passes here first, so
 * a members' page opens in its own tab and Back stays in that tab (docs/navigation.md).
 */
export const redirectSystemPath: NativeIntent['redirectSystemPath'] = ({ path, initial }) => {
  const page = linkInTab(path);
  // While the app is running and locked, the link waits, so its screen never opens above the lock.
  if (initial || !mustWaitForUnlock()) return page;
  holdPage(pageOfLink(page) as Href);
  return '';
};
