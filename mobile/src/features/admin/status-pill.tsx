import { Text, View } from 'react-native';

import { spacing } from '@/constants/theme';
import { useTranslation } from '@/i18n';
import type { Account } from '@/lib/api/members';

import { statusWords } from './member-list';

/** Words on a small cream pill, such as "Removed" or "Hidden". It grows with the phone's text size, so nothing is cut. */
export function Pill({ text, className }: { text: string; className?: string }) {
  return (
    <View
      className={`items-center justify-center rounded-full bg-tint px-snug py-thin ${className ?? ''}`}
      style={{ minHeight: spacing.lg }}
    >
      <Text className="text-center text-caption font-semibold text-foreground">{text}</Text>
    </View>
  );
}

/** "Invited" or "Removed" on a small cream pill; nothing for an active account, which is the usual one. */
export function StatusPill({ member, className }: { member: Account; className?: string }) {
  const { t } = useTranslation();
  const words = statusWords(member);
  return words ? <Pill text={t(words)} className={className} /> : null;
}
