import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadProblem } from '@/components/ui/load-problem';
import { PageHeader } from '@/components/ui/page-header';
import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';
import { size, spacing } from '@/constants/theme';
import { SettingsGroup, SettingsInfoRow, SettingsRow } from '@/features/settings/settings-rows';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';
import type { Account } from '@/lib/api/members';
import { useSession } from '@/lib/session';

import { MemberAvatar } from './member-avatar';
import { isSelf, mayChange } from './member-list';
import { sayNeedsServer } from './needs-server';
import { StatusPill } from './status-pill';
import { useMemberView } from './use-member-view';

/**
 * One account from our server (system admin only): name, email, role, and Remove access after
 * asking first. The id comes from a link, so a made-up or unknown one shows "not found".
 */
export function MemberScreen({ accountId }: { accountId: unknown }) {
  const { t } = useTranslation();
  const { view, retry } = useMemberView(accountId);
  if (view.show === 'not-found')
    return <ScreenPlaceholder title={t('admin.members')} message={t('admin.notFound')} />;
  if (view.show !== 'page') {
    return (
      <MemberPage>
        <PageHeader
          title={t('admin.members')}
          backLabel={t('admin.back')}
          backTo="/members/admin-members"
        />
        {view.show === 'shimmer' ? <HeadPlaceholder /> : null}
        {view.show === 'problem' ? (
          <LoadProblem title={t('admin.cantLoadOne')} onRetry={retry} />
        ) : null}
      </MemberPage>
    );
  }
  return (
    <MemberPage>
      <MemberHead member={view.member} />
      <AccountGroup member={view.member} />
      <RemoveGroup member={view.member} />
    </MemberPage>
  );
}

function MemberPage({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { isTablet } = useScreenSize();
  const edges = useSafePadding({ top: spacing.sm, side: isTablet ? spacing.xl : spacing.md });
  return (
    <ScrollView
      className="bg-background"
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

/** The initials' and role's shapes while the account loads (decision 0064). */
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

/** Back with the name as the title, then the initials, role, email and "Removed" when it is. */
function MemberHead({ member }: { member: Account }) {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader
        title={member.fullName}
        backLabel={t('admin.back')}
        backTo="/members/admin-members"
      />
      <View className="items-center gap-sm">
        <MemberAvatar member={member} size={size.thumbLarge} />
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
  const router = useRouter();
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
          onPress={() => router.push(`/members/admin-name/${member.id}`)}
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

/** Remove access, asked first; never on the admin's own account. */
function RemoveGroup({ member }: { member: Account }) {
  const { t } = useTranslation();
  const session = useSession();
  if (!mayChange(member, session)) return null;
  const name = member.fullName;
  const confirm = () =>
    Alert.alert(t('admin.detail.removeTitle', { name }), t('admin.detail.removeText', { name }), [
      { text: t('admin.cancel'), style: 'cancel' },
      {
        text: t('admin.detail.remove'),
        style: 'destructive',
        onPress: () => sayNeedsServer(t, () => undefined),
      },
    ]);
  return (
    <SettingsGroup>
      <SettingsRow
        label={t('admin.detail.remove')}
        icon="user-minus"
        kind="action"
        danger
        onPress={confirm}
      />
    </SettingsGroup>
  );
}
