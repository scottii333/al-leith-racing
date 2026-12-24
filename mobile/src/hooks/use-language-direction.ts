import { reloadAppAsync } from 'expo';
import { useLocales } from 'expo-localization';
import { useEffect } from 'react';
import { I18nManager } from 'react-native';

import { resolveLanguage } from '@/i18n';
import {
  forgetLayoutReload,
  getLanguageChoice,
  type LanguageChoice,
  markLanguageReload,
  mayReloadForLayout,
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
 * Both switches follow the language: if right to left stayed allowed, a phone set to Arabic would
 * keep English right to left and the app would reload on every start.
 */
function setLayoutDirection(rightToLeft: boolean) {
  I18nManager.allowRTL(rightToLeft);
  I18nManager.forceRTL(rightToLeft);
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
  setLayoutDirection(wantsRightToLeft(choice, phoneLanguage));
  markLanguageReload();
  await reloadAppAsync('The member changed the language');
}

/**
 * Turns the layout around when it does not fit the language, also for "Same as my phone": an earlier
 * choice stays saved in the phone. The app reloads for it once at most, never again and again.
 */
export function matchLayoutToLanguage(phoneLanguage: string | null | undefined) {
  const choice = getLanguageChoice();
  if (!needsReload(I18nManager.isRTL, choice, phoneLanguage)) return forgetLayoutReload();
  setLayoutDirection(wantsRightToLeft(choice, phoneLanguage));
  if (mayReloadForLayout()) void reloadAppAsync('Match the layout to the language');
}

/** Checks the layout's direction when the app opens and when the phone's own language changes. */
export function useLanguageDirection() {
  const phoneLanguage = useLocales()[0]?.languageCode;
  useEffect(() => matchLayoutToLanguage(phoneLanguage), [phoneLanguage]);
}
