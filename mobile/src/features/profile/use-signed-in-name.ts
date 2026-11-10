import { useTranslation } from '@/i18n';
import { useSession } from '@/lib/session';

/** The signed-in person's name: a trainer's from the team, else the name the admin gave them. */
export function useSignedInName(): string {
  const { t } = useTranslation();
  const session = useSession();
  if (!session) return '';
  if (session.role === 'trainer') return t(`team.members.${session.trainerKey}.name`);
  return session.fullName ?? t(`members.roles.${session.role}`);
}
