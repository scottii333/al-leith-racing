import { useLocalSearchParams } from 'expo-router';

import { AdminOnly } from '@/features/admin/admin-only';
import { TrainerEditScreen } from '@/features/admin-content/trainers/trainer-edit-screen';

/** A trainer's editor, a sheet over the Trainers list. */
export default function AdminContentTrainerRoute() {
  const { key } = useLocalSearchParams<{ key: string }>();
  return (
    <AdminOnly>
      <TrainerEditScreen link={key} />
    </AdminOnly>
  );
}
