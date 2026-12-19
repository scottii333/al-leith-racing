import { AdminOnly } from '@/features/admin/admin-only';
import { ReorderScreen } from '@/features/admin-content/trainers/reorder-screen';

/** Reorder the Team page's trainers, a sheet over the Trainers list. */
export default function AdminContentTrainersOrderRoute() {
  return (
    <AdminOnly>
      <ReorderScreen />
    </AdminOnly>
  );
}
