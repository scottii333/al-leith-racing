import { AdminOnly } from '@/features/admin/admin-only';
import { InviteSheet } from '@/features/admin/invite-sheet';

/** Invite a member, a sheet over Members. */
export default function AdminInviteRoute() {
  return (
    <AdminOnly>
      <InviteSheet />
    </AdminOnly>
  );
}
