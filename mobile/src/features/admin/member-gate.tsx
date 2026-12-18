import type { ReactNode } from 'react';
import { View } from 'react-native';

import { LoadProblem } from '@/components/ui/load-problem';
import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { useTranslation } from '@/i18n';
import type { Account } from '@/lib/api/members';

import { useMemberView } from './use-member-view';

const MEMBERS = '/members/(account)/admin-members';

type MemberGateProps = {
  /** The id from the sheet's link, which nobody checked yet. */
  accountId: unknown;
  title: string;
  children: (member: Account) => ReactNode;
};

/**
 * A sheet's account: its form once known, "not found" for a made-up or unknown id. Opened from the
 * account's page it is already saved, so the wait shows nothing.
 */
export function MemberGate({ accountId, title, children }: MemberGateProps) {
  const { t } = useTranslation();
  const { view, retry } = useMemberView(accountId);
  if (view.show === 'page') return <>{children(view.member)}</>;
  if (view.show === 'not-found')
    return (
      <ScreenPlaceholder
        title={title}
        message={t('admin.notFound')}
        back={{ label: t('admin.cancel'), fallback: MEMBERS, sheet: true }}
      />
    );
  if (view.show !== 'problem') return null;
  return (
    <View className="flex-1 bg-background p-md">
      <LoadProblem title={t('admin.cantLoadOne')} onRetry={retry} />
    </View>
  );
}
