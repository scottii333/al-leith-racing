import * as WebBrowser from 'expo-web-browser';

import { claimAppOpen } from '@/hooks/use-open-screen';
import { type Language, useTranslation } from '@/i18n';
import { type WebsitePage, websitePage } from '@/lib/data/contact';

/**
 * Opens one of our website's legal pages inside the app. It takes the lock the app's own pages use,
 * so a quick double tap cannot open it twice.
 */
export function openWebsitePage(language: Language, page: WebsitePage): void {
  if (!claimAppOpen()) return;
  void WebBrowser.openBrowserAsync(websitePage(language, page));
}

/** The same, in the language the app is shown in. Settings and the end of Home both use it. */
export function useWebsitePage() {
  const { language } = useTranslation();
  return (page: WebsitePage) => openWebsitePage(language, page);
}
