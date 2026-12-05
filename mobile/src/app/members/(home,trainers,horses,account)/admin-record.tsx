import { AdminOnly } from '@/features/admin/admin-only';
import { RecordScreen } from '@/features/admin/record-screen';

/** Account › Admin record. */
export default function AdminRecordRoute() {
  return (
    <AdminOnly>
      <RecordScreen />
    </AdminOnly>
  );
}
