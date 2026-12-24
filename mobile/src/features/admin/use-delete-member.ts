import { useDeleteForm } from '@/features/settings/use-delete-form';
import { useCloseWithPageUnder } from '@/hooks/use-close-page';
import { useTranslation } from '@/i18n';
import { deleteMember, useSavedLists } from '@/lib/api/delete-member';
import { showToast } from '@/lib/toast';

import { afterDelete } from './after-delete';

/** The form that deletes a member's account, then leaves both this page and the account's own page. */
export function useDeleteMember(id: string) {
  const { t } = useTranslation();
  const close = useCloseWithPageUnder('admin-member/[key]', 'admin-members');
  const lists = useSavedLists();
  return useDeleteForm(async (password, letGo) => {
    const answer = await deleteMember(id, password);
    const leave = () => {
      letGo();
      close();
      showToast(t('deleteAccount.deleted'));
    };
    afterDelete(answer, { leave, forget: () => lists.forget(id), reload: lists.reload });
    return answer;
  });
}
