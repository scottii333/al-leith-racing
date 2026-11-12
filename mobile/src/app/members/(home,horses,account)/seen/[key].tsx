import { useLocalSearchParams } from 'expo-router';

import { SeenSheet } from '@/features/post/seen-sheet';

/** Who watched an update, as a sheet over the update. Only its trainer sees the names. */
export default function MembersSeenRoute() {
  const { key } = useLocalSearchParams<{ key: string }>();
  return <SeenSheet postKey={key} />;
}
