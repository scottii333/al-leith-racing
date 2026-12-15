import { Alert } from 'react-native';

import type { useTranslation } from '@/i18n';

type T = ReturnType<typeof useTranslation>['t'];

/** A change our server does not keep yet (the admin's, a trainer's): say so honestly instead of pretending. */
export function sayNeedsServer(t: T, then: () => void) {
  Alert.alert(t('settings.needsServer'), undefined, [{ text: t('admin.ok'), onPress: then }]);
}
