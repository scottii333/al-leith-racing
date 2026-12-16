import { useLocalSearchParams } from 'expo-router';

import { HorseScreen } from '@/features/horses/horse-screen';

/** One horse, opened as /members/horse/<key> from Horses, Account or a profile. */
export default function MembersHorseRoute() {
  const { key } = useLocalSearchParams<{ key: string }>();
  return <HorseScreen horseKey={key} />;
}
