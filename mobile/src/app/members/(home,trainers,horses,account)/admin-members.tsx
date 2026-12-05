import { AdminOnly } from '@/features/admin/admin-only';
import { MembersScreen } from '@/features/admin/members-screen';

/** Account › Members, the system admin's list of accounts. */
export default function AdminMembersRoute() {
  return (
    <AdminOnly>
      <MembersScreen />
    </AdminOnly>
  );
}
