import { Alert } from 'react-native';

import type { useTranslation } from '@/i18n';

type T = ReturnType<typeof useTranslation>['t'];

/** The admin's changes need our server; until it exists, say so honestly instead of pretending. */
export function sayNeedsServer(t: T, then: () => void) {
  Alert.alert(t('settings.needsServer'), undefined, [{ text: t('admin.ok'), onPress: then }]);
}
