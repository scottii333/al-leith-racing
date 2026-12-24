import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadProblem } from '@/components/ui/load-problem';
import { PageHeader } from '@/components/ui/page-header';
import { pullDownControl, PullDownNote } from '@/components/ui/pull-down';
import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { AndroidStatusBarStrip } from '@/components/ui/status-bar-strip';
import { size, spacing } from '@/constants/theme';
import { SettingsGroup, SettingsInfoRow, SettingsRow } from '@/features/settings/settings-rows';
import { useOpenScreen } from '@/hooks/use-open-screen';
import type { PullDown } from '@/hooks/use-pull-refresh';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';
import type { Account } from '@/lib/api/members';
import { useSession } from '@/lib/session';

import { HeadPlaceholder, MemberHead } from './member-head';
import { isSelf, mayChange } from './member-list';
import { RemoveGroup } from './remove-group';
import { useMemberView } from './use-member-view';

/**
 * One account from our server (system admin only): name, email, role, and Remove access after
 * asking first. The id comes from a link, so a made-up or unknown one shows "not found".
 */
export function MemberScreen({ accountId }: { accountId: unknown }) {
  const { t } = useTranslation();
  const { view, retry, pull } = useMemberView(accountId);
  if (view.show === 'not-found')
    return (
      <ScreenPlaceholder
        message={t('admin.notFound')}
        icon="user-circle"
        back={{ label: t('admin.back'), fallback: '/members/(account)/admin-members' }}
      />
    );
  if (view.show !== 'page') {
    return (
      <MemberPage>
        <View className="gap-md">
          <BackRow />
          {view.show === 'shimmer' ? <HeadPlaceholder /> : null}
          {view.show === 'problem' ? (
            <LoadProblem title={t('admin.cantLoadOne')} onRetry={retry} />
          ) : null}
        </View>
      </MemberPage>
    );
  }
  return (
    <MemberPage pull={pull}>
      <View className="gap-compact">
        <BackRow />
        <MemberHead member={view.member} />
      </View>
      <PullDownNote pull={pull} />
      <AccountGroup member={view.member} />
      <RemoveGroup member={view.member} />
    </MemberPage>
  );
}

/** Only Back: the canvas draws no title on an account's page. */
function BackRow() {
  const { t } = useTranslation();
  return <PageHeader backLabel={t('admin.back')} fallback="/members/(account)/admin-members" />;
}

function MemberPage({ children, pull }: { children: ReactNode; pull?: PullDown }) {
  const insets = useSafeAreaInsets();
  const edges = useSafePadding({ top: spacing.sm, side: spacing.md });
  return (
    <>
      <ScrollView
        className="bg-background"
        refreshControl={pullDownControl(pull)}
        contentInsetAdjustmentBehavior="never"
        contentContainerClassName="gap-lg self-center"
        contentContainerStyle={{
          ...edges,
          width: '100%',
          paddingBottom: insets.bottom + size.tabBar + spacing.xl,
        }}
      >
        {children}
      </ScrollView>
      <AndroidStatusBarStrip />
    </>
  );
}

/**
 * Name opens its sheet only where our server allows the change; the role is always read only. The
 * admin's own account, another admin and a removed account show the name read only too.
 */
function AccountGroup({ member }: { member: Account }) {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  const session = useSession();
  const label = t('admin.detail.name');
  const changeable = mayChange(member, session);
  return (
    <SettingsGroup
      title={t('admin.detail.account')}
      footnote={isSelf(member, session) ? t('admin.detail.selfNote') : undefined}
    >
      {changeable ? (
        <SettingsRow
          label={label}
          value={member.fullName}
          icon="user-circle"
          onPress={() => openScreen(`/members/admin-name/${member.id}`)}
        />
      ) : (
        <SettingsInfoRow label={label} value={member.fullName} icon="user-circle" />
      )}
      {/* The role is fixed at the invite. To change it, delete the account and invite the person again. */}
      <SettingsInfoRow
        label={t('admin.detail.role')}
        value={t(`members.roles.${member.role}`)}
        icon="badge"
      />
    </SettingsGroup>
  );
}
