import { Text, View } from 'react-native';

import { useTranslation } from '@/i18n';
import type { Account } from '@/lib/api/members';

/**
 * "Removed" on a small cream pill. Invited and Active are not shown: our server does not mark an
 * account active at its first sign-in yet (issue #194).
 */
export function StatusPill({ member, className }: { member: Account; className?: string }) {
  const { t } = useTranslation();
  if (member.status !== 'removed') return null;
  return (
    <View
      className={`h-lg items-center justify-center rounded-full bg-tint px-snug ${className ?? ''}`}
    >
      <Text className="text-caption font-semibold text-foreground">{t('admin.removed')}</Text>
    </View>
  );
}
