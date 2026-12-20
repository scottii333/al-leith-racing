import { WinsScreen } from '@/features/admin-content/wins/wins-screen';
import { AdminOnly } from '@/features/admin/admin-only';

/** Account › Admin › Content › Wins, the system admin's list of the public wins. */
export default function AdminContentWinsRoute() {
  return (
    <AdminOnly>
      <WinsScreen />
    </AdminOnly>
  );
}
