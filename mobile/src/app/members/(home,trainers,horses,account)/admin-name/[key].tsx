import { useLocalSearchParams } from 'expo-router';

import { AdminOnly } from '@/features/admin/admin-only';
import { NameSheet } from '@/features/admin/name-sheet';

/** Correct name, a sheet over the account's page. */
export default function AdminNameRoute() {
  const { key } = useLocalSearchParams<{ key: string }>();
  return (
    <AdminOnly>
      <NameSheet accountId={key} />
    </AdminOnly>
  );
}
