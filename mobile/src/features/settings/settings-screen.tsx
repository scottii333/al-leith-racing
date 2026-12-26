import { Linking, Platform, Pressable, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabPageScroll } from '@/components/navigation/tab-bar-shrink';
import { arrowForward } from '@/components/ui/arrow-icons';
import { Icon } from '@/components/ui/icon';
import { AndroidStatusBarStrip } from '@/components/ui/status-bar-strip';
import { size, spacing } from '@/constants/theme';
import { AdminGroup } from '@/features/admin/admin-group';
import { usePushRow } from '@/features/notifications/use-push-row';
import { SignedInAvatar } from '@/features/profile/signed-in-avatar';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTheme } from '@/hooks/use-theme';
import { useWebsitePage } from '@/hooks/use-website-page';
import { useTranslation } from '@/i18n';
import { type Session, useSession } from '@/lib/session';

import { SettingsTitle, Version } from './settings-header-footer';
import { SettingsGroup, SettingsRow, SettingsSwitchRow } from './settings-rows';
import { useFaceIdSwitch } from './use-face-id-switch';
import { useSignOut } from './use-sign-out';

/**
 * Settings: sign-in, the app, help, Sign out, Delete account (decision 0097), and the version at
 * the bottom.
 */
type SettingsScreenProps = {
  /** True when it is the Account tab itself (owners and the admin, decision 0038): no Back. */
  asTab?: boolean;
};

export function SettingsScreen({ asTab = false }: SettingsScreenProps) {
  const { t, language } = useTranslation();
  const openScreen = useOpenScreen();
  const insets = useSafeAreaInsets();
  // Only the Account tab shrinks the menu; Settings opened from a trainer's profile keeps it full size.
  const { ref: scrollRef, onScroll } = useTabPageScroll(asTab);
  const edges = useSafePadding({ top: spacing.sm, side: spacing.md });
  const faceId = useFaceIdSwitch();

  return (
    <>
      <Animated.ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        className="bg-background"
        contentInsetAdjustmentBehavior="never"
        contentContainerClassName="gap-edge self-center"
        contentContainerStyle={{
          ...edges,
          width: '100%',
          paddingBottom: insets.bottom + size.tabBar + spacing.xl,
        }}
      >
        <SettingsTitle asTab={asTab} />
        <ProfileCard onPress={() => openScreen('/members/edit-profile')} />
        <AdminGroup />
        <SettingsGroup title={t('settings.signIn')}>
          <SettingsRow
            label={t('settings.changePassword')}
            icon="lock"
            onPress={() => openScreen('/members/change-password')}
          />
          <SettingsSwitchRow
            label={t('settings.faceId', { type: faceId.name })}
            icon={faceId.kind === 'face-id' || faceId.kind === 'face' ? 'face-scan' : 'fingerprint'}
            value={faceId.on}
            onChange={faceId.change}
          />
        </SettingsGroup>
        <SettingsGroup title={t('settings.app')}>
          {/* Android has no push notifications yet, so there is nothing to switch on there. */}
          {Platform.OS === 'ios' ? <NotificationsRow /> : null}
          <SettingsRow
            label={t('settings.language')}
            value={t(`language.${language}`)}
            icon="globe"
            onPress={() => openScreen('/members/language')}
          />
        </SettingsGroup>
        <HelpGroup />
        <AccountActions />
        <Version />
      </Animated.ScrollView>
      <AndroidStatusBarStrip />
    </>
  );
}

/** Until iOS was asked once, its Settings lists no Notifications to switch on, so the row asks instead. */
function NotificationsRow() {
  const { t } = useTranslation();
  const { row, press } = usePushRow();
  const asks = row === 'ask';
  return (
    <SettingsRow
      label={t('settings.notifications')}
      sub={asks ? undefined : t('settings.notificationsSub')}
      icon="bell"
      kind={asks ? 'action' : 'external'}
      onPress={() => void (asks ? press() : Linking.openSettings())}
    />
  );
}

/** Contact, and the privacy policy and terms, which open on our website inside the app. */
function HelpGroup() {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  const openPage = useWebsitePage();
  return (
    <SettingsGroup title={t('settings.help')}>
      <SettingsRow
        label={t('settings.contact')}
        icon="chats"
        onPress={() => openScreen('/members/contact')}
      />
      <SettingsRow
        label={t('settings.privacy')}
        icon="shield"
        kind="external"
        onPress={() => openPage('privacy')}
      />
      <SettingsRow
        label={t('settings.terms')}
        icon="file-text"
        kind="external"
        onPress={() => openPage('terms')}
      />
    </SettingsGroup>
  );
}

/** The name and role line of whoever is signed in, from their account. */
function signedInLabels(session: Session | undefined, t: ReturnType<typeof useTranslation>['t']) {
  if (!session) return { name: '', role: '' };
  const role = t(`members.roles.${session.role}`);
  return { name: session.fullName ?? role, role };
}

/** Your photo (or the logo), name and role; the whole card opens Edit profile. */
function ProfileCard({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { name, role } = signedInLabels(useSession(), t);
  const caption = t('settings.profileCaption', { role });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${caption}`}
      onPress={onPress}
      className="min-h-profile flex-row items-center gap-compact rounded-card border border-hairline bg-surface px-md py-xs active:opacity-70"
    >
      <SignedInAvatar size={size.avatar} />
      <View className="flex-1 gap-thin">
        <Text className="font-display text-heading text-foreground">{name}</Text>
        <Text className="text-caption text-muted">{caption}</Text>
      </View>
      <Icon name={arrowForward()} size={16} color={theme.muted} />
    </Pressable>
  );
}

/** Sign out, after asking first, and Delete account on its own below it, so one is never tapped for the other. */
function AccountActions() {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  const signOut = useSignOut();
  return (
    <>
      <SettingsGroup>
        <SettingsRow
          label={t('settings.signOut')}
          icon="sign-out"
          kind="action"
          danger
          onPress={signOut}
        />
      </SettingsGroup>
      <SettingsGroup>
        <SettingsRow
          label={t('deleteAccount.title')}
          icon="trash"
          danger
          onPress={() => openScreen('/members/delete-account')}
        />
      </SettingsGroup>
    </>
  );
}
