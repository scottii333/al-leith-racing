import { PageHeader } from '@/components/ui/page-header';
import { useTranslation } from '@/i18n';
import { useSession } from '@/lib/session';

import { DeleteAccountPage } from './delete-account-page';
import { settingsHref } from './settings-href';
import { useDeleteAccount } from './use-delete-account';

/**
 * Settings › Delete account: Cognito checks the password, then our server deletes the account at once
 * (rule R21, decision 0097).
 */
export function DeleteAccountScreen() {
  const { t } = useTranslation();
  const session = useSession();
  const form = useDeleteAccount();
  const trainer = session?.role === 'trainer';
  return (
    <DeleteAccountPage
      goes={[t('deleteAccount.goes'), ...(trainer ? [t('deleteAccount.goesTrainer')] : [])]}
      passwordLabel={t('signIn.password.label')}
      form={form}
    >
      <PageHeader
        title={t('deleteAccount.title')}
        backLabel={t('password.back')}
        backTo={settingsHref(session)}
      />
    </DeleteAccountPage>
  );
}
