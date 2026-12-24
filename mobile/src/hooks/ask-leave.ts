import { Alert } from 'react-native';

import type { MessageKey, useTranslation } from '@/i18n';

/** Asks before leaving a page that is still sending; "Keep waiting" stays, Leave goes. */
export function askLeave(
  t: ReturnType<typeof useTranslation>['t'],
  title: MessageKey,
  onLeave: () => void,
) {
  Alert.alert(t(title), undefined, [
    { text: t('newPost.keepWaiting'), style: 'cancel' },
    { text: t('newPost.leave'), style: 'destructive', onPress: onLeave },
  ]);
}
