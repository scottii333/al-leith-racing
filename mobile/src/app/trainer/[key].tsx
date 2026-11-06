import { useLocalSearchParams } from 'expo-router';

import { TrainerSheet } from '@/features/team/trainer-sheet';

/** A trainer's details as a sheet, opened from Team or a race report as /trainer/<key>. */
export default function TrainerScreen() {
  const { key } = useLocalSearchParams<{ key: string }>();
  return <TrainerSheet memberKey={key} />;
}
