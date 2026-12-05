import { Text, View } from 'react-native';

import { SettingsGroup, SettingsRow } from '@/features/settings/settings-rows';
import { useTranslation } from '@/i18n';
import { getTeam, type TeamKey } from '@/lib/data/team';

type TrainerChoicesProps = {
  value: TeamKey | undefined;
  onChange: (key: TeamKey) => void;
  error?: string;
};

/** Which trainer on the team a trainer account belongs to (rule R2), one tick at a time. */
export function TrainerChoices({ value, onChange, error }: TrainerChoicesProps) {
  const { t } = useTranslation();
  return (
    <View className="gap-sm">
      <SettingsGroup title={t('admin.fields.trainer')} footnote={t('admin.fields.trainerHelp')}>
        {getTeam().map((member) => (
          <SettingsRow
            key={member.key}
            label={t(`team.members.${member.key}.name`)}
            sub={t(`team.members.${member.key}.role`)}
            selected={member.key === value}
            onPress={() => onChange(member.key)}
          />
        ))}
      </SettingsGroup>
      {error ? (
        <Text accessibilityRole="alert" className="px-xs text-caption text-error">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
