import { useLocalSearchParams } from 'expo-router';

import { AdminOnly } from '@/features/admin/admin-only';
import { MemberScreen } from '@/features/admin/member-screen';

/** One account, opened from Members as /members/admin-member/<account id>. */
export default function AdminMemberRoute() {
  const { key } = useLocalSearchParams<{ key: string }>();
  return (
    <AdminOnly>
      <MemberScreen accountId={key} />
    </AdminOnly>
  );
}
