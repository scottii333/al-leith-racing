import { Pressable, Text, useWindowDimensions, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { arrowForward } from '@/components/ui/arrow-icons';
import { LogoAvatar } from '@/components/ui/logo-avatar';
import { size } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import type { Account } from '@/lib/api/members';

import { statusWords } from './member-list';
import { StatusPill } from './status-pill';

const LARGE_TEXT = 1.3;

type MemberRowProps = { member: Account; onPress: () => void };

/** One account in Members: photo or logo, name, role, "Review account", "Invited" or "Removed" when it is, and an arrow. */
export function MemberRow({ member, onPress }: MemberRowProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const review = member.isReview ? t('admin.reviewAccount') : undefined;
  const role = [t(`members.roles.${member.role}`), review].filter(Boolean).join(' · ');
  const status = statusWords(member);
  // With large text the pill goes under the words, so neither is squeezed.
  const pillUnder = useWindowDimensions().fontScale > LARGE_TEXT;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[t('admin.open', { name: member.fullName }), role, status && t(status)]
        .filter(Boolean)
        .join(', ')}
      onPress={onPress}
      className="min-h-touch flex-row items-center gap-compact px-md py-compact active:opacity-70"
    >
      <LogoAvatar photoUrl={member.photoUrl} size={size.avatar} />
      <View className="flex-1 gap-hair">
        <Text className="text-body text-foreground">{member.fullName}</Text>
        <Text className="text-caption text-muted">{role}</Text>
        {pillUnder ? <StatusPill member={member} className="mt-xs self-start" /> : null}
      </View>
      {pillUnder ? null : <StatusPill member={member} />}
      <Icon name={arrowForward()} size={14} color={theme.muted} />
    </Pressable>
  );
}
