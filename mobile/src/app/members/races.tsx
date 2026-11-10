import { RacesScreen } from '@/features/races/races-screen';
import { TrainerRacesScreen } from '@/features/races/trainer-races-screen';
import { useSession } from '@/lib/session';

/** Members' Races tab. A trainer sees only the races they add; others see the race days for now. */
export default function MembersRacesRoute() {
  const session = useSession();
  if (session?.role === 'trainer') return <TrainerRacesScreen trainer={session.trainerKey} />;
  return <RacesScreen />;
}
