import { OwnerHorsesScreen } from '@/features/horses/owner-horses-screen';
import { TrainerHorsesScreen } from '@/features/horses/trainer-horses-screen';
import { useSession } from '@/lib/session';

/** Members' Horses tab. A trainer sees and adds their own horses; owners and the admin see every horse. */
export default function MembersHorsesRoute() {
  const session = useSession();
  if (session?.role === 'trainer') return <TrainerHorsesScreen />;
  return <OwnerHorsesScreen />;
}
