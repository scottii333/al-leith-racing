import { reloadAppAsync } from 'expo';
import { useLocales } from 'expo-localization';
import { useEffect } from 'react';
import { I18nManager } from 'react-native';

import { resolveLanguage } from '@/i18n';
import {
  getLanguageChoice,
  type LanguageChoice,
  markLanguageReload,
  saveLanguageChoice,
} from '@/lib/language-choice';

/** True when the layout must run right to left (Arabic). */
export function wantsRightToLeft(choice: LanguageChoice, phoneLanguage: string | null | undefined) {
  return resolveLanguage(choice, phoneLanguage) === 'ar';
}

/**
 * True when the new choice turns the layout around (English and Arabic read in opposite directions).
 * The phone can only turn the layout when the app starts, so only then does the app reload.
 */
export function needsReload(
  rightToLeftNow: boolean,
  choice: LanguageChoice,
  phoneLanguage: string | null | undefined,
) {
  return wantsRightToLeft(choice, phoneLanguage) !== rightToLeftNow;
}

/**
 * Saves the member's language. The words change at once; when the reading direction changes too,
 * the app reloads once and reopens on the Language screen, still signed in.
 */
export async function switchLanguage(
  choice: LanguageChoice,
  phoneLanguage: string | null | undefined,
) {
  saveLanguageChoice(choice);
  if (!needsReload(I18nManager.isRTL, choice, phoneLanguage)) return;
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(wantsRightToLeft(choice, phoneLanguage));
  markLanguageReload();
  await reloadAppAsync('The member changed the language');
}

/**
 * Keeps the layout's direction in step with the saved language when the app opens, for example
 * after the phone's own language changed. Restarts once only when they differ.
 */
export function useLanguageDirection() {
  const phoneLanguage = useLocales()[0]?.languageCode;
  useEffect(() => {
    const choice = getLanguageChoice();
    if (choice === 'phone') return;
    const rightToLeft = wantsRightToLeft(choice, phoneLanguage);
    if (I18nManager.isRTL === rightToLeft) return;
    I18nManager.allowRTL(true);
    I18nManager.forceRTL(rightToLeft);
    void reloadAppAsync('Match the layout to the saved language');
  }, [phoneLanguage]);
}
