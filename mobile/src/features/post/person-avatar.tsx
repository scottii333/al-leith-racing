import { InitialsAvatar } from '@/components/ui/initials-avatar';
import { useTranslation } from '@/i18n';
import type { Person } from '@/lib/person';

/** How to write a person's name: from their account, or their role when the account has none. */
export function usePersonName(): (person: Person) => string {
  const { t } = useTranslation();
  return (person) => person.name ?? t(`members.roles.${person.role ?? 'owner'}`);
}

/** A person's initials on navy: accounts have no photo in the app yet (issue #199). */
export function PersonAvatar({ person, size }: { person: Person; size: number }) {
  const nameOf = usePersonName();
  return (
    <InitialsAvatar name={nameOf(person)} size={size} textClassName="text-caption font-semibold" />
  );
}
