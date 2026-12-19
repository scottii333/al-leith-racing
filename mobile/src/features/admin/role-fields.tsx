import { Text, View } from 'react-native';

import { useTranslation } from '@/i18n';

import { ChoiceChips } from './choice-chips';
import { INVITE_ROLES, type InviteRole } from './member-input';

type RoleFieldsProps = { role: InviteRole; onRole: (role: InviteRole) => void };

/** The role, shared by Invite and Change role. No Team page link: an account stands on its own (decision 0063). */
export function RoleFields({ role, onRole }: RoleFieldsProps) {
  const { t } = useTranslation();
  return (
    <View className="gap-sm">
      <Text className="text-label text-foreground">{t('admin.fields.role')}</Text>
      <ChoiceChips
        label={t('admin.fields.role')}
        choices={INVITE_ROLES}
        value={role}
        wordOf={(choice) => t(`members.roles.${choice}`)}
        onChange={onRole}
        look="choice"
      />
    </View>
  );
}
