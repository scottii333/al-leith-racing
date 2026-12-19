import { useMemo } from 'react';

import { buildPublicViews } from '@/features/public-content/public-views';
import { useTranslation } from '@/i18n';
import { useContent } from '@/lib/content/use-content';

/**
 * The team, the wins and the stable numbers for the Home, Team and Wins screens, in the app's
 * language. The copy bundled in the app shows at once, then the newest answer from our server.
 */
export function usePublicContent() {
  const { content } = useContent();
  const { language } = useTranslation();
  return useMemo(() => buildPublicViews(content, language), [content, language]);
}
