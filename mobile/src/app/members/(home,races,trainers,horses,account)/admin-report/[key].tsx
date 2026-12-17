import { useLocalSearchParams } from 'expo-router';

import { AdminOnly } from '@/features/admin/admin-only';
import { ReportScreen } from '@/features/admin/report-screen';

/** One report, opened from Reports as /members/admin-report/<report id>. */
export default function AdminReportRoute() {
  const { key } = useLocalSearchParams<{ key: string }>();
  return (
    <AdminOnly>
      <ReportScreen reportId={key} />
    </AdminOnly>
  );
}
