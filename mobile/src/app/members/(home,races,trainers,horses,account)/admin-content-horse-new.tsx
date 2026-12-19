import { HorseEditor } from '@/features/admin-content/horses/horse-editor';
import { AdminOnly } from '@/features/admin/admin-only';

/** Add horse, a sheet over the Horses list. */
export default function AdminContentHorseNewRoute() {
  return (
    <AdminOnly>
      <HorseEditor />
    </AdminOnly>
  );
}
