import { useLocalSearchParams } from 'expo-router';

import { WinGate } from '@/features/admin-content/wins/win-gate';
import { AdminOnly } from '@/features/admin/admin-only';

/** Edit win, a sheet over the Wins list. */
export default function AdminContentWinRoute() {
  const { key } = useLocalSearchParams<{ key: string }>();
  return (
    <AdminOnly>
      <WinGate winId={key} />
    </AdminOnly>
  );
}
