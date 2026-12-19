import { useTranslation } from '@/i18n';
import type { Person } from '@/lib/person';

/** How to write a person's name: from their account, or their role when the account has none. */
export function usePersonName(): (person: Person) => string {
  const { t } = useTranslation();
  return (person) => person.name ?? t(`members.roles.${person.role ?? 'owner'}`);
}
