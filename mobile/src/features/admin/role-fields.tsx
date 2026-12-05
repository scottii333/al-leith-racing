import { Text, View } from 'react-native';

import { useTranslation } from '@/i18n';
import type { TeamKey } from '@/lib/data/team';

import { ChoiceChips } from './choice-chips';
import { INVITE_ROLES, type InviteRole } from './member-input';
import { TrainerChoices } from './trainer-choices';

type RoleFieldsProps = {
  role: InviteRole;
  trainer: TeamKey | undefined;
  onRole: (role: InviteRole) => void;
  onTrainer: (key: TeamKey) => void;
  trainerError?: string;
};

/** Role, then the trainer list when the account is a trainer's. Shared by Invite and Change role. */
export function RoleFields({ role, trainer, onRole, onTrainer, trainerError }: RoleFieldsProps) {
  const { t } = useTranslation();
  return (
    <>
      <View className="gap-sm">
        <Text className="text-label text-foreground">{t('admin.fields.role')}</Text>
        <ChoiceChips
          label={t('admin.fields.role')}
          choices={INVITE_ROLES}
          value={role}
          wordOf={(choice) => t(`members.roles.${choice}`)}
          onChange={onRole}
        />
      </View>
      {role === 'trainer' ? (
        <TrainerChoices value={trainer} onChange={onTrainer} error={trainerError} />
      ) : null}
    </>
  );
}
