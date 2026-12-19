import { WinGate } from '@/features/admin-content/wins/win-gate';
import { AdminOnly } from '@/features/admin/admin-only';

/** Add win, a sheet over the Wins list. */
export default function AdminContentWinNewRoute() {
  return (
    <AdminOnly>
      <WinGate adding />
    </AdminOnly>
  );
}
