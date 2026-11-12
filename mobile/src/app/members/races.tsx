import { OwnerRacesScreen } from '@/features/races/owner-races-screen';
import { TrainerRacesScreen } from '@/features/races/trainer-races-screen';
import { useSession } from '@/lib/session';

/** Members' Races tab. A trainer sees only the races they add; owners and the admin choose a trainer. */
export default function MembersRacesRoute() {
  const session = useSession();
  if (session?.role === 'trainer') return <TrainerRacesScreen trainer={session.trainerKey} />;
  return <OwnerRacesScreen />;
}
