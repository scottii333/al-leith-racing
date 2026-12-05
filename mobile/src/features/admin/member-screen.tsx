import { useRouter } from 'expo-router';
import { Alert, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PageHeader } from '@/components/ui/page-header';
import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { size, spacing } from '@/constants/theme';
import { SettingsGroup, SettingsRow } from '@/features/settings/settings-rows';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';

import { MemberAvatar } from './member-avatar';
import { type AdminMember, findAdminMember, isSelf } from './member-list';
import { sayNeedsServer } from './needs-server';
import { StatusPill } from './status-pill';
import { useMemberName, useMemberRole } from './use-member-name';

/**
 * One account (system admin only): name, role and status, each change on its own sheet, and Remove
 * access after asking first. The key comes from a link, so an unknown one shows "not found".
 */
export function MemberScreen({ memberKey }: { memberKey: unknown }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { isTablet } = useScreenSize();
  const edges = useSafePadding({ top: spacing.sm, side: isTablet ? spacing.xl : spacing.md });
  const member = findAdminMember(memberKey);
  if (!member)
    return <ScreenPlaceholder title={t('admin.members')} message={t('admin.notFound')} />;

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
      <MemberHead member={member} />
      <AccountGroup member={member} />
      {member.key === 'me' ? null : <TrainerGroup member={member} />}
      <RemoveGroup member={member} />
    </ScrollView>
  );
}

/** Back with the name as the title, then the photo, role and status. */
function MemberHead({ member }: { member: AdminMember }) {
  const { t } = useTranslation();
  const name = useMemberName()(member);
  const role = useMemberRole()(member);
  return (
    <>
      <PageHeader title={name} backLabel={t('admin.back')} backTo="/members/admin-members" />
      <View className="items-center gap-sm">
        <MemberAvatar member={member} size={size.thumbLarge} />
        <Text className="text-label text-muted">{role}</Text>
        <StatusPill />
      </View>
    </>
  );
}

/** Name and role open their sheets; the admin cannot change their own role. */
function AccountGroup({ member }: { member: AdminMember }) {
  const { t } = useTranslation();
  const router = useRouter();
  const name = useMemberName()(member);
  const self = isSelf(member);
  return (
    <SettingsGroup
      title={t('admin.detail.account')}
      footnote={self ? t('admin.detail.selfNote') : undefined}
    >
      <SettingsRow
        label={t('admin.detail.name')}
        value={name}
        icon={{ ios: 'person.crop.circle', android: 'person' }}
        onPress={() => router.push(`/members/admin-name/${member.key}`)}
      />
      {self ? null : (
        <SettingsRow
          label={t('admin.detail.role')}
          value={t(`members.roles.${member.kind}`)}
          icon={{ ios: 'person.2', android: 'badge' }}
          onPress={() => router.push(`/members/admin-role/${member.key}`)}
        />
      )}
    </SettingsGroup>
  );
}

/** A trainer account opens the trainer's own profile. */
function TrainerGroup({ member }: { member: AdminMember }) {
  const { t } = useTranslation();
  const router = useRouter();
  const name = useMemberName()(member);
  return (
    <SettingsGroup title={t('admin.detail.trainerProfile')}>
      <SettingsRow
        label={t('admin.detail.openProfile', { name })}
        icon={{ ios: 'figure.equestrian.sports', android: 'person' }}
        onPress={() => router.push(`/members/member/${member.key}`)}
      />
    </SettingsGroup>
  );
}

/** Remove access, asked first; never on the admin's own account. */
function RemoveGroup({ member }: { member: AdminMember }) {
  const { t } = useTranslation();
  const name = useMemberName()(member);
  if (isSelf(member)) return null;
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
        icon={{ ios: 'person.badge.minus', android: 'person_remove' }}
        kind="action"
        danger
        onPress={confirm}
      />
    </SettingsGroup>
  );
}
