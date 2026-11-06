import { useCallback } from 'react';
import { Share } from 'react-native';

import { type Language, translate, useTranslation } from '@/i18n';
import type { Win } from '@/lib/data/wins';
import { formatDate } from '@/lib/format-date';

/** The sentence shared for a win, in the phone's language. Kept apart so it can be tested. */
export function shareText(win: Win, language: Language): string {
  return translate(language, 'report.shareText', {
    horse: win.horse,
    race: translate(language, `wins.${win.key}.race`),
    venue: translate(language, `wins.${win.key}.venue`),
    date: formatDate(win.isoDate, language),
  });
}

/** Opens the phone's own share menu (Messages, WhatsApp and so on) for a win. */
export function useShareWin() {
  const { language } = useTranslation();
  return useCallback(
    (win: Win) => {
      // A closed menu or a refused share is not an error the person needs to see.
      Share.share({ message: shareText(win, language) }).catch(() => undefined);
    },
    [language],
  );
}
