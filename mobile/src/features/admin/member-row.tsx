import { SymbolView } from 'expo-symbols';
import { Pressable, Text, View } from 'react-native';

import { arrowForward } from '@/components/ui/arrow-icons';
import { size } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

import { MemberAvatar } from './member-avatar';
import type { AdminMember } from './member-list';
import { StatusPill } from './status-pill';
import { useMemberName, useMemberRole } from './use-member-name';

type MemberRowProps = { member: AdminMember; onPress: () => void };

/** One account in Members: photo, name, role, status, and an arrow to its page. */
export function MemberRow({ member, onPress }: MemberRowProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const name = useMemberName()(member);
  const role = useMemberRole()(member);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('admin.open', { name })}, ${role}, ${t('admin.active')}`}
      onPress={onPress}
      className="min-h-touch flex-row items-center gap-compact px-md py-compact active:opacity-70"
    >
      <MemberAvatar member={member} size={size.avatar} />
      <View className="flex-1 gap-hair">
        <Text className="text-body text-foreground">{name}</Text>
        <Text className="text-caption text-muted">{role}</Text>
      </View>
      <StatusPill />
      <SymbolView name={arrowForward()} size={14} weight="semibold" tintColor={theme.muted} />
    </Pressable>
  );
}
