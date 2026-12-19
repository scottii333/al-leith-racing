import { Pressable, Text, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { arrowForward } from '@/components/ui/arrow-icons';
import { LogoAvatar } from '@/components/ui/logo-avatar';
import { size } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import type { Account } from '@/lib/api/members';

import { StatusPill } from './status-pill';

type MemberRowProps = { member: Account; onPress: () => void };

/** One account in Members: photo or logo, name, role, "Removed" when it is, and an arrow to its page. */
export function MemberRow({ member, onPress }: MemberRowProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const role = t(`members.roles.${member.role}`);
  const removed = member.status === 'removed' ? t('admin.removed') : undefined;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[t('admin.open', { name: member.fullName }), role, removed]
        .filter(Boolean)
        .join(', ')}
      onPress={onPress}
      className="min-h-touch flex-row items-center gap-compact px-md py-compact active:opacity-70"
    >
      <LogoAvatar photoUrl={member.photoUrl} size={size.avatar} />
      <View className="flex-1 gap-hair">
        <Text className="text-body text-foreground">{member.fullName}</Text>
        <Text className="text-caption text-muted">{role}</Text>
      </View>
      <StatusPill member={member} />
      <Icon name={arrowForward()} size={14} color={theme.muted} />
    </Pressable>
  );
}
