import { useLocalSearchParams } from 'expo-router';

import { WinReport } from '@/features/wins/win-report';

/** A race report, opened from Home or Wins as /win/<key>. */
export default function WinReportScreen() {
  const { key } = useLocalSearchParams<{ key: string }>();
  return <WinReport winKey={key} />;
}
