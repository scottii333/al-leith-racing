import { Alert } from 'react-native';

import type { useTranslation } from '@/i18n';

type T = ReturnType<typeof useTranslation>['t'];

/** An admin change our server does not keep yet: say so honestly instead of pretending. */
export function sayNeedsServer(t: T, then: () => void) {
  Alert.alert(t('common.notChanged'), undefined, [{ text: t('admin.ok'), onPress: then }]);
}
