import { useCallback } from 'react';
import { Share } from 'react-native';

import { type Language, translate, useTranslation } from '@/i18n';
import type { PublicWin } from '@/features/public-content/public-views';
import { formatDate } from '@/lib/format-date';
import { nameAfterThe } from '@/lib/name-after-the';
import { duringSystemPrompt } from '@/lib/system-prompt';

/** The sentence shared for a win, in the phone's language. Kept apart so it can be tested. */
export function shareText(win: PublicWin, language: Language): string {
  return translate(language, 'report.shareText', {
    horse: win.horse,
    // The Arabic sentence says no "the", so it keeps the race's whole name.
    race: language === 'ar' ? win.race : nameAfterThe(win.race),
    venue: win.venue,
    date: formatDate(win.isoDate, language),
  });
}

/** Opens the phone's own share menu (Messages, WhatsApp and so on) for a win. */
export function useShareWin() {
  const { language } = useTranslation();
  return useCallback(
    (win: PublicWin) => {
      // A closed menu or a refused share is not an error the person needs to see.
      duringSystemPrompt(() => Share.share({ message: shareText(win, language) })).catch(
        () => undefined,
      );
    },
    [language],
  );
}
