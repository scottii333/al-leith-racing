import { useRouter } from 'expo-router';
import { Alert } from 'react-native';

import { useTranslation } from '@/i18n';
import { signOut } from '@/lib/auth';

/** Sign out, after asking first: the same question in Settings and on the Community rules screen. */
export function useSignOut() {
  const { t } = useTranslation();
  const router = useRouter();
  return () =>
    Alert.alert(t('settings.signOutConfirm'), undefined, [
      { text: t('settings.cancel'), style: 'cancel' },
      {
        text: t('settings.signOut'),
        style: 'destructive',
        onPress: () => {
          router.replace('/home');
          void signOut();
        },
      },
    ]);
}
