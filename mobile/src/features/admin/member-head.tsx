import { Text, View } from 'react-native';

import { LogoAvatar } from '@/components/ui/logo-avatar';
import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';
import { size } from '@/constants/theme';
import { useTranslation } from '@/i18n';
import type { Account } from '@/lib/api/members';

import { statusWords } from './member-list';
import { Pill, StatusPill } from './status-pill';

/** The photo's and role's shapes while the account loads (decision 0064). */
export function HeadPlaceholder() {
  return (
    <Skeleton>
      <View className="items-center gap-xs">
        <View style={{ width: size.memberPhoto, height: size.memberPhoto }}>
          <SkeletonBlock className="h-full w-full rounded-full" />
        </View>
        <SkeletonBlock className="h-md w-1/3 rounded-sm" />
      </View>
    </Skeleton>
  );
}

/** The photo or logo, the role in ink, the email, and "Review account", "Invited" or "Removed" when it is. */
export function MemberHead({ member }: { member: Account }) {
  const { t } = useTranslation();
  return (
    <View className="items-center">
      <LogoAvatar photoUrl={member.photoUrl} size={size.memberPhoto} />
      <Text className="mt-xs text-body font-semibold text-foreground">
        {t(`members.roles.${member.role}`)}
      </Text>
      {member.email ? (
        <Text selectable className="mt-thin text-caption text-muted">
          {member.email}
        </Text>
      ) : null}
      {member.isReview || statusWords(member) ? (
        <View className="mt-compact flex-row flex-wrap justify-center gap-sm">
          {member.isReview ? <Pill text={t('admin.reviewAccount')} /> : null}
          <StatusPill member={member} />
        </View>
      ) : null}
    </View>
  );
}
