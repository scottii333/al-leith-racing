import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { Eyebrow } from '@/components/ui/eyebrow';
import { Button } from '@/components/ui/button';
import { GlassPill } from '@/components/ui/glass-pill';
import { FocusedStatusBar } from '@/components/ui/focused-status-bar';
import { spacing } from '@/constants/theme';
import { BrandMark } from '@/features/home/brand-mark';
import type { PublicWin } from '@/features/public-content/public-views';
import { latestPhotoWin } from '@/features/public-content/select-public';
import { usePublicContent } from '@/features/public-content/use-public-content';
import { SignInPhoto, usePhotoCaption } from '@/features/sign-in/sign-in-photo';
import { useBiometricName } from '@/hooks/use-biometric-name';
import { useTheme } from '@/hooks/use-theme';
import { claimAppOpen, useOpenScreen } from '@/hooks/use-open-screen';
import { usePressOnce } from '@/hooks/use-press-once';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';
import { signOut, unlockHere } from '@/lib/auth';
import { useSession } from '@/lib/session';

import { setAppCovered, setAppLocked, setSwitchingAccount } from './app-lock';
import { dropHeldPage } from './held-page';
import { landedAfterSignIn } from './start-up';
import { unlockName } from './unlock-name';

/** How long the Sign in page takes to slide over the unlock screen. */
const SLIDE_MS = 800;

/**
 * Shown when the app opens with Face ID or fingerprint unlock on: it asks only when the button is
 * pressed, and the password is always there instead (decisions 0013 and 0109).
 */
export function UnlockScreen() {
  const win = latestPhotoWin(usePublicContent().wins);
  // With no win to show, the screen still has its button, so nobody is left on a blank layer (issue 586).
  return win ? <UnlockOverPhoto win={win} /> : <UnlockLayout />;
}

/** To the public Home without signing out: the members' area stays locked (decision 0113). */
function browseAsVisitor() {
  // Search sits in the same corner of Home, so a second quick tap must not open it.
  if (!claimAppOpen()) return;
  // A link waiting behind the lock would only bring this screen back.
  dropHeldPage();
  landedAfterSignIn();
  setAppLocked(true);
  // Sheets left open over the members' pages go too, so none stays above the public Home.
  if (router.canDismiss()) router.dismissAll();
  router.replace('/home');
  setAppCovered(false);
}

/** Face ID (or fingerprint) asked when the button is pressed, and the password way in, each safe from double taps. */
function useUnlock() {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  const [busy, setBusy] = useState(false);

  const signInWithPassword = useCallback(async () => {
    // This screen stays up until Sign in is open, so the Welcome page under it never shows.
    setSwitchingAccount(true);
    try {
      await signOut();
      setAppLocked(false);
      openScreen('/sign-in');
    } finally {
      // After the Sign in page has slid over this one, which takes well under a second.
      setTimeout(() => setSwitchingAccount(false), SLIDE_MS);
    }
  }, [openScreen]);

  const unlock = useCallback(async () => {
    setBusy(true);
    let result: Awaited<ReturnType<typeof unlockHere>>;
    try {
      result = await unlockHere(t('unlock.prompt'));
    } finally {
      // Even an unexpected failure frees the button, so the person can try again.
      setBusy(false);
    }
    // Only a good unlock or a change opens the screen; after a change the person is already signed out.
    if (result === 'unlocked' || result === 'changed') setAppLocked(false);
    if (result === 'changed') {
      // Android cuts an alert's title after two lines, so what to do next goes under it.
      Alert.alert(t('unlock.changed'), t('unlock.changedNext'), [
        { text: t('unlock.ok'), onPress: () => openScreen('/sign-in') },
      ]);
    } else if (result === 'locked-out') {
      // Too many wrong tries: the password is the way in until the phone lets the face or finger work again.
      Alert.alert(t('unlock.lockedOut'), undefined, [
        { text: t('unlock.ok'), style: 'cancel' },
        { text: t('unlock.usePassword'), onPress: () => void signInWithPassword() },
      ]);
    } else if (result === 'failed') {
      Alert.alert(t('unlock.failed'), undefined, [{ text: t('unlock.ok') }]);
    }
  }, [t, openScreen, signInWithPassword]);

  // Signing out twice, or opening Sign in twice, would happen on a double tap.
  const usePassword = usePressOnce(signInWithPassword);

  return { busy, unlock, usePassword };
}

/** The latest win's photo, as on Sign in, with the unlock button and the password way in. */
function UnlockOverPhoto({ win }: { win: PublicWin }) {
  return <UnlockLayout win={win} caption={usePhotoCaption(win)} />;
}

type UnlockLayoutProps = { win?: PublicWin; caption?: string };

/** The unlock screen itself; without a win it is the dark cover alone. */
function UnlockLayout({ win, caption }: UnlockLayoutProps) {
  const { t } = useTranslation();
  const { busy, unlock, usePassword } = useUnlock();
  const { name: biometricName } = useBiometricName();
  const theme = useTheme();
  const name = unlockName(useSession());
  const topBar = useSafePadding({ top: spacing.md, side: spacing.edge });
  const page = useSafePadding({ bottom: spacing.lg, side: spacing.md });

  return (
    <View className="flex-1 bg-hero-scrim">
      <FocusedStatusBar style="light" />
      {win ? <SignInPhoto win={win} /> : null}
      <ScrollView
        contentContainerClassName="grow justify-end items-center"
        contentContainerStyle={{ ...page, paddingTop: spacing.lg }}
      >
        <View className="w-full max-w-form gap-lg">
          <View className="gap-sm px-xs">
            {caption ? <Eyebrow className="text-eyebrow text-hero-text">{caption}</Eyebrow> : null}
            <Text accessibilityRole="header" className="font-display text-hero text-hero-text">
              {t('signIn.welcome')}
            </Text>
            {name ? <Text className="text-button text-hero-text">{name}</Text> : null}
          </View>
          <View className="gap-md rounded-hero bg-surface p-edge">
            <Button
              title={t('unlock.button', { type: biometricName })}
              onPress={() => void unlock()}
              loading={busy}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ busy: usePassword.busy }}
              onPress={usePassword.press}
              className="min-h-touch items-center justify-center active:opacity-70"
            >
              {usePassword.busy ? (
                <ActivityIndicator color={theme.primary} />
              ) : (
                <Text className="text-label text-primary">{t('unlock.otherAccount')}</Text>
              )}
            </Pressable>
          </View>
        </View>
      </ScrollView>
      <View
        pointerEvents="box-none"
        className="absolute flex-row items-center justify-between"
        style={[{ top: 0, left: 0, right: 0 }, topBar]}
      >
        <BrandMark />
        <GlassPill onPhoto label={t('unlock.browse')} icon="close" onPress={browseAsVisitor} />
      </View>
    </View>
  );
}
