import type { SymbolViewProps } from 'expo-symbols';
import { I18nManager } from 'react-native';

/** An icon with one name per phone family: Apple's on iPhone, Google's on Android. */
export type IconName = Extract<SymbolViewProps['name'], object>;

const forward = { ios: 'arrow.right', android: 'arrow_forward' } as const;
const back = { ios: 'arrow.left', android: 'arrow_back' } as const;

/** An arrow that points the way people read: right in English, left in Arabic. */
export function arrowForward(): IconName {
  return I18nManager.isRTL ? back : forward;
}

/** The opposite arrow, for a Back button. */
export function arrowBack(): IconName {
  return I18nManager.isRTL ? forward : back;
}
