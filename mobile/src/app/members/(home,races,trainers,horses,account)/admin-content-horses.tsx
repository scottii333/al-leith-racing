import { HorsesScreen } from '@/features/admin-content/horses/horses-screen';
import { AdminOnly } from '@/features/admin/admin-only';

/** Account › Admin › Content › Horses, the system admin's list of the public horses. */
export default function AdminContentHorsesRoute() {
  return (
    <AdminOnly>
      <HorsesScreen />
    </AdminOnly>
  );
}
