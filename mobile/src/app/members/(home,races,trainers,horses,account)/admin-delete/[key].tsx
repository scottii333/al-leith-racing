import { useLocalSearchParams } from 'expo-router';

import { AdminOnly } from '@/features/admin/admin-only';
import { DeleteMemberScreen } from '@/features/admin/delete-member-screen';

/** Delete a member's account, a page over the account's own page. */
export default function AdminDeleteRoute() {
  const { key } = useLocalSearchParams<{ key: string }>();
  return (
    <AdminOnly>
      <DeleteMemberScreen accountId={key} />
    </AdminOnly>
  );
}
