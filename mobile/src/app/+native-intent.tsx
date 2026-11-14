import type { NativeIntent } from 'expo-router';

import { linkInTab } from '@/features/launch/link-tab';

/**
 * Every link that opens the app (a notification, the website, another app) passes here first, so
 * a members' page opens in its own tab and Back stays in that tab (docs/navigation.md).
 */
export const redirectSystemPath: NativeIntent['redirectSystemPath'] = ({ path }) => linkInTab(path);
