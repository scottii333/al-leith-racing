import { Pressable, Text, View } from 'react-native';

import { useTranslation } from '@/i18n';
import type { Session } from '@/lib/session';

/** The two practice accounts the development build can sign in as (decision 0027). */
export const DEV_SESSIONS = {
  trainer: { role: 'trainer', trainerKey: 'burke' },
  owner: { role: 'owner' },
} as const satisfies Record<string, Session>;

export type DevChoice = keyof typeof DEV_SESSIONS;

type Props = { value: DevChoice; onChange: (choice: DevChoice) => void };

/**
 * Development build only: choose which view Sign in opens, until real sign-in reads the role from
 * our server. Karl Burke is a real trainer, so every word in his view stays true.
 */
export function DevRoleChoice({ value, onChange }: Props) {
  const { t } = useTranslation();
  const options: { key: DevChoice; label: string }[] = [
    { key: 'trainer', label: `${t('members.roles.trainer')} · ${t('team.members.burke.name')}` },
    { key: 'owner', label: t('members.roles.owner') },
  ];

  return (
    <View className="gap-sm">
      <Text className="text-caption text-muted">{t('signIn.devAs')}</Text>
      <View accessibilityRole="radiogroup" className="flex-row gap-sm rounded-full bg-tint p-xs">
        {options.map((option) => {
          const on = option.key === value;
          return (
            <Pressable
              key={option.key}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => onChange(option.key)}
              className={`min-h-control flex-1 items-center justify-center rounded-full px-sm active:opacity-70 ${
                on ? 'bg-primary' : 'bg-transparent'
              }`}
            >
              <Text
                numberOfLines={2}
                className={`text-center text-label ${on ? 'text-on-primary' : 'text-primary'}`}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
