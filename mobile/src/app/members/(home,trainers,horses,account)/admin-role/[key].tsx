import { useLocalSearchParams } from 'expo-router';

import { AdminOnly } from '@/features/admin/admin-only';
import { RoleSheet } from '@/features/admin/role-sheet';

/** Change role, a sheet over the account's page. */
export default function AdminRoleRoute() {
  const { key } = useLocalSearchParams<{ key: string }>();
  return (
    <AdminOnly>
      <RoleSheet accountId={key} />
    </AdminOnly>
  );
}
