import { useLocalSearchParams } from 'expo-router';

import { RaceScreen } from '@/features/races/race-screen';

/** One race, opened as /members/race/<id> from a race card or a notification. */
export default function MembersRaceRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RaceScreen raceId={id} />;
}
