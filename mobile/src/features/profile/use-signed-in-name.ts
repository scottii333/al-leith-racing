import { useTranslation } from '@/i18n';
import { useSession } from '@/lib/session';

/** The signed-in person's name, as the admin gave it, or their role when the account has none. */
export function useSignedInName(): string {
  const { t } = useTranslation();
  const session = useSession();
  if (!session) return '';
  return session.fullName ?? t(`members.roles.${session.role}`);
}
