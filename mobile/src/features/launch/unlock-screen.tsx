import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { FocusedStatusBar } from '@/components/ui/focused-status-bar';
import { spacing } from '@/constants/theme';
import { BrandMark } from '@/features/home/brand-mark';
import { SignInPhoto, usePhotoCaption } from '@/features/sign-in/sign-in-photo';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';
import { signOut, unlockHere } from '@/lib/auth';
import { getLatestWins, type Win } from '@/lib/data/wins';

import { setAppLocked } from './app-lock';

// "Face ID" is Apple's name; Android phones use a fingerprint or the face.
const ANDROID = Platform.OS === 'android';

/**
 * Shown when the app opens with Face ID or fingerprint unlock on: it asks at once, and the
 * password is always there instead (decision 0013).
 */
export function UnlockScreen() {
  const win = getLatestWins(1)[0];
  return win ? <UnlockOverPhoto win={win} /> : null;
}

/** The latest win's photo, as on Sign in, with the unlock button and the password way in. */
function UnlockOverPhoto({ win }: { win: Win }) {
  const { t } = useTranslation();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const caption = usePhotoCaption(win);
  const topBar = useSafePadding({ top: spacing.md, side: spacing.edge });
  const page = useSafePadding({ bottom: spacing.lg, side: spacing.md });

  const signInWithPassword = useCallback(async () => {
    await signOut();
    setAppLocked(false);
    router.push('/sign-in');
  }, [router]);

  const unlock = useCallback(async () => {
    setBusy(true);
    const result = await unlockHere(t('unlock.prompt'));
    setBusy(false);
    // A cancel keeps the lock; after a change the person is already signed out, so there is nothing to lock.
    if (result !== 'cancelled') setAppLocked(false);
    if (result === 'changed') {
      Alert.alert(t('unlock.changed'), undefined, [
        { text: t('unlock.ok'), onPress: () => router.push('/sign-in') },
      ]);
    }
  }, [t, router]);

  // Ask once, straight away, as other apps do; the button is there to try again after a cancel.
  const asked = useRef(false);
  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    void unlock();
  }, [unlock]);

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
            <Text className="opacity-90 text-eyebrow uppercase tracking-widest text-hero-text">
              {caption}
            </Text>
            <Text
              accessibilityRole="header"
              className="font-display text-hero text-hero-text tablet:text-hero-lg"
            >
              {t('signIn.welcome')}
            </Text>
            <Text className="opacity-90 text-body text-hero-text">
              {t(ANDROID ? 'unlock.subtitleAndroid' : 'unlock.subtitle')}
            </Text>
          </View>
          <View className="gap-md rounded-hero bg-surface p-edge">
            <Button
              title={t(ANDROID ? 'unlock.buttonAndroid' : 'unlock.button')}
              onPress={() => void unlock()}
              loading={busy}
            />
            <Pressable
              accessibilityRole="button"
              onPress={() => void signInWithPassword()}
              className="active:opacity-60 min-h-touch items-center justify-center"
            >
              <Text className="text-label text-primary">{t('unlock.usePassword')}</Text>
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
