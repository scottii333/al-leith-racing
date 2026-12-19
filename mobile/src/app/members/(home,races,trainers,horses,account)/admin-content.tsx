import { ContentHomeScreen } from '@/features/admin-content/content-home-screen';
import { AdminOnly } from '@/features/admin/admin-only';

/** Account › Admin › Content, where the system admin manages the public trainers, horses and wins. */
export default function AdminContentRoute() {
  return (
    <AdminOnly>
      <ContentHomeScreen />
    </AdminOnly>
  );
}
