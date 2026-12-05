import { I18nManager } from 'react-native';

import type { IconName } from '@/components/ui/icon';

/** An arrow that points the way people read: right in English, left in Arabic. */
export function arrowForward(): IconName {
  return I18nManager.isRTL ? 'arrow-left' : 'arrow-right';
}

/** The opposite arrow, for a Back button. */
export function arrowBack(): IconName {
  return I18nManager.isRTL ? 'arrow-right' : 'arrow-left';
}

/** A small caret that points the way people read, for rows that open another page. */
export function caretForward(): IconName {
  return I18nManager.isRTL ? 'caret-left' : 'caret-right';
}
