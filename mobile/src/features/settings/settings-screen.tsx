import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import * as WebBrowser from 'expo-web-browser';
import { Alert, Linking, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { arrowForward } from '@/components/ui/arrow-icons';
import { size, spacing } from '@/constants/theme';
import { AdminGroup } from '@/features/admin/admin-group';
import { SignedInAvatar } from '@/features/profile/signed-in-avatar';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { signOut as endSignIn } from '@/lib/auth';
import { type Session, useSession } from '@/lib/session';
import { websitePage } from '@/lib/data/contact';

import { SettingsTitle, Version } from './settings-header-footer';
import { SettingsGroup, SettingsRow, SettingsSwitchRow } from './settings-rows';
import { TestingTools } from './testing-tools';
import { useFaceIdSwitch } from './use-face-id-switch';

/**
 * Settings: sign-in, the app, help, Sign out, and the version at the bottom. There is no Delete
 * account, because the system admin creates and removes accounts.
 */
type SettingsScreenProps = {
  /** True when it is the Account tab itself (owners and the admin, decision 0038): no Back. */
  asTab?: boolean;
};

export function SettingsScreen({ asTab = false }: SettingsScreenProps) {
  const { t, language } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isTablet } = useScreenSize();
  const edges = useSafePadding({ top: spacing.sm, side: isTablet ? spacing.xl : spacing.md });
  const faceId = useFaceIdSwitch();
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
      <SettingsTitle asTab={asTab} />
      <ProfileCard onPress={() => router.push('/members/edit-profile')} />
      <AdminGroup />
      <SettingsGroup title={t('settings.signIn')}>
        <SettingsRow
          label={t('settings.changePassword')}
          icon={{ ios: 'lock', android: 'lock' }}
          onPress={() => router.push('/members/change-password')}
        />
        <SettingsSwitchRow
          // "Face ID" is Apple's name; Android phones use a fingerprint or the face.
          label={t(Platform.OS === 'ios' ? 'settings.faceId' : 'settings.faceIdAndroid')}
          sub={t('settings.faceIdSub')}
          icon={{ ios: 'faceid', android: 'fingerprint' }}
          value={faceId.on}
          onChange={faceId.change}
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
      {__DEV__ ? <TestingTools /> : null}
      <Version />
    </ScrollView>
  );
}

/** The name and role line of whoever is signed in: a trainer from the team, or an owner. */
function signedInLabels(session: Session | undefined, t: ReturnType<typeof useTranslation>['t']) {
  if (!session) return { name: '', role: '' };
  if (session.role === 'trainer') {
    return {
      name: t(`team.members.${session.trainerKey}.name`),
      role: t(`team.members.${session.trainerKey}.role`),
    };
  }
  const role = t(`members.roles.${session.role}`);
  return { name: session.fullName ?? role, role };
}

/** Your photo (or initials), name and role; the whole card opens Edit profile. */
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
      className="min-h-touch flex-row items-center gap-compact rounded-card border border-hairline bg-surface px-md py-compact active:opacity-70"
    >
      <SignedInAvatar size={size.avatar} />
      <View className="flex-1 gap-hair">
        <Text className="font-display text-heading text-foreground">{name}</Text>
        <Text className="text-caption text-muted">{caption}</Text>
      </View>
      <SymbolView name={arrowForward()} size={16} weight="semibold" tintColor={theme.muted} />
    </Pressable>
  );
}

/** Sign out, after asking first. */
function AccountActions() {
  const { t } = useTranslation();
  const router = useRouter();
  const signOut = () =>
    Alert.alert(t('settings.signOutConfirm'), undefined, [
      { text: t('settings.cancel'), style: 'cancel' },
      {
        text: t('settings.signOut'),
        style: 'destructive',
        onPress: () => {
          router.replace('/home');
          void endSignIn();
        },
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
    </SettingsGroup>
  );
}
