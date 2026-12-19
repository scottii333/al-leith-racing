import { useLocalSearchParams } from 'expo-router';

import { HorseGate } from '@/features/admin-content/horses/horse-gate';
import { AdminOnly } from '@/features/admin/admin-only';

/** Edit horse, a sheet over the Horses list. */
export default function AdminContentHorseRoute() {
  const { key } = useLocalSearchParams<{ key: string }>();
  return (
    <AdminOnly>
      <HorseGate horseId={key} />
    </AdminOnly>
  );
}
