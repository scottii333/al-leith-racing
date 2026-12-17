import { AdminOnly } from '@/features/admin/admin-only';
import { ReportsScreen } from '@/features/admin/reports-screen';

/** Account › Reports, the system admin's list of reports (decision 0075). */
export default function AdminReportsRoute() {
  return (
    <AdminOnly>
      <ReportsScreen />
    </AdminOnly>
  );
}
