import { AdminOnly } from '@/features/admin/admin-only';
import { TrainersScreen } from '@/features/admin-content/trainers/trainers-screen';

/** Account › Admin › Content › Trainers, where the system admin manages the Team page's trainers. */
export default function AdminContentTrainersRoute() {
  return (
    <AdminOnly>
      <TrainersScreen />
    </AdminOnly>
  );
}
