import { AdminOnly } from '@/features/admin/admin-only';
import { TrainerEditor } from '@/features/admin-content/trainers/trainer-editor';

/** Add a trainer to the Team page, a sheet over the Trainers list. */
export default function AdminContentTrainerNewRoute() {
  return (
    <AdminOnly>
      <TrainerEditor trainer={undefined} />
    </AdminOnly>
  );
}
