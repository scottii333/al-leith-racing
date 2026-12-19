import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadProblem } from '@/components/ui/load-problem';
import { LogoAvatar } from '@/components/ui/logo-avatar';
import { PageHeader } from '@/components/ui/page-header';
import { pullDownControl, PullDownNote } from '@/components/ui/pull-down';
import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';
import { size, spacing } from '@/constants/theme';
import { SettingsGroup, SettingsInfoRow, SettingsRow } from '@/features/settings/settings-rows';
import { useOpenScreen } from '@/hooks/use-open-screen';
import type { PullDown } from '@/hooks/use-pull-refresh';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';
import type { Account } from '@/lib/api/members';
import { useSession } from '@/lib/session';

import { isSelf, mayChange } from './member-list';
import { RemoveGroup } from './remove-group';
import { StatusPill } from './status-pill';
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
        title={t('admin.members')}
        message={t('admin.notFound')}
        back={{ label: t('admin.back'), fallback: '/members/(account)/admin-members' }}
      />
    );
  if (view.show !== 'page') {
    return (
      <MemberPage>
        <PageHeader
          title={t('admin.members')}
          backLabel={t('admin.back')}
          fallback="/members/(account)/admin-members"
        />
        {view.show === 'shimmer' ? <HeadPlaceholder /> : null}
        {view.show === 'problem' ? (
          <LoadProblem title={t('admin.cantLoadOne')} onRetry={retry} />
        ) : null}
      </MemberPage>
    );
  }
  return (
    <MemberPage pull={pull}>
      <MemberHead member={view.member} />
      <PullDownNote pull={pull} />
      <AccountGroup member={view.member} />
      <RemoveGroup member={view.member} />
    </MemberPage>
  );
}

function MemberPage({ children, pull }: { children: ReactNode; pull?: PullDown }) {
  const insets = useSafeAreaInsets();
  const { isTablet } = useScreenSize();
  const edges = useSafePadding({ top: spacing.sm, side: isTablet ? spacing.xl : spacing.md });
  return (
    <ScrollView
      className="bg-background"
      refreshControl={pullDownControl(pull)}
      contentInsetAdjustmentBehavior="never"
      contentContainerClassName="gap-lg self-center tablet:max-w-form"
      contentContainerStyle={{
        ...edges,
        width: '100%',
        paddingBottom: insets.bottom + size.tabBar + spacing.xl,
      }}
    >
      {children}
    </ScrollView>
  );
}

/** The photo's and role's shapes while the account loads (decision 0064). */
function HeadPlaceholder() {
  return (
    <Skeleton>
      <View className="items-center gap-sm">
        <View style={{ width: size.thumbLarge, height: size.thumbLarge }}>
          <SkeletonBlock className="h-full w-full rounded-full" />
        </View>
        <SkeletonBlock className="h-compact w-1/3 rounded-sm" />
      </View>
    </Skeleton>
  );
}

/** Back with the name as the title, then the photo or logo, role, email and "Removed" when it is. */
function MemberHead({ member }: { member: Account }) {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader
        title={member.fullName}
        backLabel={t('admin.back')}
        fallback="/members/(account)/admin-members"
      />
      <View className="items-center gap-sm">
        <LogoAvatar photoUrl={member.photoUrl} size={size.thumbLarge} />
        <Text className="text-label text-muted">{t(`members.roles.${member.role}`)}</Text>
        {member.email ? (
          <Text selectable className="text-caption text-muted">
            {member.email}
          </Text>
        ) : null}
        <StatusPill member={member} />
      </View>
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
