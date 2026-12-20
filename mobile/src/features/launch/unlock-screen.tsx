import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { Eyebrow } from '@/components/ui/eyebrow';
import { Button } from '@/components/ui/button';
import { FocusedStatusBar } from '@/components/ui/focused-status-bar';
import { spacing } from '@/constants/theme';
import { BrandMark } from '@/features/home/brand-mark';
import type { PublicWin } from '@/features/public-content/public-views';
import { usePublicContent } from '@/features/public-content/use-public-content';
import { SignInPhoto, usePhotoCaption } from '@/features/sign-in/sign-in-photo';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { usePressOnce } from '@/hooks/use-press-once';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';
import { signOut, unlockHere } from '@/lib/auth';
import { useSession } from '@/lib/session';

import { setAppLocked } from './app-lock';
import { unlockName } from './unlock-name';

// "Face ID" is Apple's name; Android phones use a fingerprint or the face.
const ANDROID = Platform.OS === 'android';

/**
 * Shown when the app opens with Face ID or fingerprint unlock on: it asks at once, and the
 * password is always there instead (decision 0013).
 */
export function UnlockScreen() {
  const win = usePublicContent().wins[0];
  return win ? <UnlockOverPhoto win={win} /> : null;
}

/** Face ID (or fingerprint) asked once on arrival, and the password way in, each safe from double taps. */
function useUnlock() {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  const [busy, setBusy] = useState(false);

  const signInWithPassword = useCallback(async () => {
    await signOut();
    setAppLocked(false);
    openScreen('/sign-in');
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
      Alert.alert(t('unlock.changed'), undefined, [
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

  // Ask once, straight away, as other apps do; the button is there to try again after a cancel.
  const asked = useRef(false);
  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    void unlock();
  }, [unlock]);

  return { busy, unlock, usePassword };
}

/** The latest win's photo, as on Sign in, with the unlock button and the password way in. */
function UnlockOverPhoto({ win }: { win: PublicWin }) {
  const { t } = useTranslation();
  const { busy, unlock, usePassword } = useUnlock();
  const caption = usePhotoCaption(win);
  const name = unlockName(useSession());
  const topBar = useSafePadding({ top: spacing.md, side: spacing.edge });
  const page = useSafePadding({ bottom: spacing.lg, side: spacing.md });

  return (
    <View className="flex-1 bg-hero-scrim">
      <FocusedStatusBar style="light" />
      <SignInPhoto win={win} />
      <ScrollView
        contentContainerClassName="grow justify-end items-center"
        contentContainerStyle={{ ...page, paddingTop: spacing.lg }}
      >
        <View className="w-full max-w-form gap-lg">
          <View className="gap-sm px-xs">
            <Eyebrow className="opacity-90 text-eyebrow text-hero-text">{caption}</Eyebrow>
            <Text accessibilityRole="header" className="font-display text-hero text-hero-text">
              {t('signIn.welcome')}
            </Text>
            {name ? <Text className="text-button text-hero-text">{name}</Text> : null}
          </View>
          <View className="gap-md rounded-hero bg-surface p-edge">
            <Button
              title={t(ANDROID ? 'unlock.buttonAndroid' : 'unlock.button')}
              onPress={() => void unlock()}
              loading={busy}
            />
            <Pressable
              accessibilityRole="button"
              onPress={usePassword.press}
              className="active:opacity-60 min-h-touch items-center justify-center"
            >
              <Text className="text-label text-primary">{t('unlock.otherAccount')}</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
      <View
        pointerEvents="box-none"
        className="absolute flex-row items-center"
        style={[{ top: 0, left: 0, right: 0 }, topBar]}
      >
        <BrandMark />
      </View>
    </View>
  );
}
