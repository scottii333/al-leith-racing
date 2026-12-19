import { StableFactsScreen } from '@/features/admin-content/stable-facts/stable-facts-screen';
import { AdminOnly } from '@/features/admin/admin-only';

/** Account › Admin › Content › Stable numbers, where the system admin edits the eleven figures and their day. */
export default function AdminContentStableRoute() {
  return (
    <AdminOnly>
      <StableFactsScreen />
    </AdminOnly>
  );
}
