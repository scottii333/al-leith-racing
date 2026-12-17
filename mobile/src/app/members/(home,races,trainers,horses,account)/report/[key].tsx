import { useLocalSearchParams } from 'expo-router';

import { ReportSheet } from '@/features/report/report-sheet';

/** Report an update or an account, a sheet: /members/report/<id>?kind=update|member&name=<account name>. */
export default function ReportRoute() {
  const { key, kind, name } = useLocalSearchParams<{ key: string; kind: string; name?: string }>();
  return <ReportSheet kind={kind} id={key} name={name} />;
}
