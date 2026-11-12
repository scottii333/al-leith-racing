import { Text, View } from 'react-native';

import { TrainerPhoto } from '@/features/team/trainer-photo';
import { useTranslation } from '@/i18n';
import { getMember } from '@/lib/data/team';
import { initials } from '@/lib/initials';
import type { Person } from '@/lib/person';

/** How to write a person's name: a trainer's from the team, a member's from their account. */
export function usePersonName(): (person: Person) => string {
  const { t } = useTranslation();
  return (person) =>
    person.kind === 'trainer'
      ? t(`team.members.${person.key}.name`)
      : (person.name ?? t('members.roles.owner'));
}

/** A trainer's portrait, or a member's initials on navy (members have no portrait in the app). */
export function PersonAvatar({ person, size }: { person: Person; size: number }) {
  const nameOf = usePersonName();
  const member = person.kind === 'trainer' ? getMember(person.key) : undefined;
  if (member) return <TrainerPhoto member={member} size={size} corner={size / 2} />;
  return (
    <View
      className="items-center justify-center rounded-full bg-primary"
      style={{ width: size, height: size }}
    >
      <Text className="text-caption font-semibold text-on-primary">{initials(nameOf(person))}</Text>
    </View>
  );
}
