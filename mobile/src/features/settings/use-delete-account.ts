import { useRouter } from 'expo-router';

import { useTranslation } from '@/i18n';
import { deleteAccount } from '@/lib/auth';
import { showToast } from '@/lib/toast';

import { useDeleteForm } from './use-delete-form';

/** The form that deletes the person's own account, then leaves for the public Home. */
export function useDeleteAccount() {
  const { t } = useTranslation();
  const router = useRouter();
  return useDeleteForm((password) =>
    deleteAccount(password, () => {
      router.replace('/home');
      showToast(t('deleteAccount.deleted'));
    }),
  );
}
