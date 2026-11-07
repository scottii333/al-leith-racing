import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo } from '@/components/ui/logo';
import { PageHeader } from '@/components/ui/page-header';
import { size, spacing } from '@/constants/theme';
import { TrainerPhoto } from '@/features/team/trainer-photo';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';
import { SAMPLE_SIGNED_IN } from '@/lib/data/community';
import { websitePage } from '@/lib/data/contact';
import { getMember } from '@/lib/data/team';

import { SettingsGroup, SettingsRow, SettingsSwitchRow } from './settings-rows';

/**
 * Settings, from the gear on Account: sign-in, the app, help, then Sign out and Delete account
 * (the App Store requires a way to delete an account, rule 5.1.1). The version is at the bottom.
 */
export function SettingsScreen() {
  const { t, language } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isTablet } = useScreenSize();
  const edges = useSafePadding({ top: spacing.sm, side: isTablet ? spacing.xl : spacing.md });
  // Kept on the phone only until sign-in is built (decision 0013).
  const [faceId, setFaceId] = useState(false);
  const openPage = (page: 'privacy' | 'terms') =>
    void WebBrowser.openBrowserAsync(websitePage(language, page));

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
      <PageHeader
        title={t('settings.title')}
        backLabel={t('settings.back')}
        fallback="/members/account"
      />
      <ProfileCard onPress={() => router.push('/members/edit-profile')} />
      <SettingsGroup title={t('settings.signIn')} footnote={t('settings.faceIdNote')}>
        <SettingsRow
          label={t('settings.changePassword')}
          icon={{ ios: 'lock', android: 'lock' }}
          onPress={() => router.push('/members/change-password')}
        />
        <SettingsSwitchRow
          label={t('settings.faceId')}
          sub={t('settings.faceIdSub')}
          icon={{ ios: 'faceid', android: 'fingerprint' }}
          value={faceId}
          onChange={setFaceId}
        />
      </SettingsGroup>
      <SettingsGroup title={t('settings.app')}>
        <SettingsRow
          label={t('settings.notifications')}
          sub={t('settings.notificationsSub')}
          icon={{ ios: 'bell', android: 'notifications' }}
          kind="external"
          onPress={() => void Linking.openSettings()}
        />
        <SettingsRow
          label={t('settings.language')}
          value={t(`language.${language}`)}
          icon={{ ios: 'globe', android: 'language' }}
          onPress={() => router.push('/members/language')}
        />
      </SettingsGroup>
      <SettingsGroup title={t('settings.help')}>
        <SettingsRow
          label={t('settings.contact')}
          icon={{ ios: 'bubble.left.and.bubble.right', android: 'forum' }}
          onPress={() => router.push('/members/contact')}
        />
        <SettingsRow
          label={t('settings.privacy')}
          icon={{ ios: 'hand.raised', android: 'privacy_tip' }}
          kind="external"
          onPress={() => openPage('privacy')}
        />
        <SettingsRow
          label={t('settings.terms')}
          icon={{ ios: 'doc.text', android: 'description' }}
          kind="external"
          onPress={() => openPage('terms')}
        />
      </SettingsGroup>
      <AccountActions />
      <Version />
    </ScrollView>
  );
}

/** Your photo and name, opening Edit profile. */
function ProfileCard({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  const me = getMember(SAMPLE_SIGNED_IN);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('settings.editProfile')}
      onPress={onPress}
      className="flex-row items-center gap-compact rounded-card border border-hairline bg-surface p-md active:opacity-70"
    >
      {me ? <TrainerPhoto member={me} size={size.avatar} corner={size.avatar / 2} /> : null}
      <View className="flex-1">
        <Text className="text-label text-foreground">
          {t(`team.members.${SAMPLE_SIGNED_IN}.name`)}
        </Text>
        <Text className="text-caption text-muted">
          {t(`team.members.${SAMPLE_SIGNED_IN}.role`)}
        </Text>
      </View>
      <Text className="text-label text-primary">{t('settings.editProfile')}</Text>
    </Pressable>
  );
}

/** Sign out and Delete account, each asking first. Deleting needs our server, so it says so. */
function AccountActions() {
  const { t } = useTranslation();
  const router = useRouter();
  const signOut = () =>
    Alert.alert(t('settings.signOutConfirm'), undefined, [
      { text: t('settings.cancel'), style: 'cancel' },
      { text: t('settings.signOut'), style: 'destructive', onPress: () => router.replace('/home') },
    ]);
  const deleteAccount = () =>
    Alert.alert(t('settings.deleteAccount'), t('settings.deleteConfirm'), [
      { text: t('settings.cancel'), style: 'cancel' },
      {
        text: t('settings.delete'),
        style: 'destructive',
        onPress: () => Alert.alert(t('settings.needsServer')),
      },
    ]);
  return (
    <SettingsGroup>
      <SettingsRow
        label={t('settings.signOut')}
        icon={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout' }}
        kind="action"
        onPress={signOut}
      />
      <SettingsRow
        label={t('settings.deleteAccount')}
        icon={{ ios: 'trash', android: 'delete' }}
        kind="action"
        danger
        onPress={deleteAccount}
      />
    </SettingsGroup>
  );
}

/** The logo and "Version 1.0.0", read from the app's own settings so it is always right. */
function Version() {
  const { t } = useTranslation();
  const version = Constants.expoConfig?.version ?? '';
  return (
    <View className="items-center gap-xs">
      <View className="rounded-sm bg-hero-logo-tile p-hair">
        <Logo size={size.thumb / 2} alt="" />
      </View>
      <Text className="text-caption text-muted">{t('settings.version', { version })}</Text>
    </View>
  );
}
