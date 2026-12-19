import { useLocalSearchParams } from 'expo-router';

import { EditUpdateScreen } from '@/features/edit-update/edit-update-screen';

/** A trainer's own update to change, a full screen: /members/edit-update/<id>. */
export default function EditUpdateRoute() {
  const { key } = useLocalSearchParams<{ key: string }>();
  return <EditUpdateScreen updateKey={key} />;
}
