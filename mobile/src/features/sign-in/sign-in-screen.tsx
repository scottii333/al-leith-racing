import { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  type ScrollViewInstance,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeOut, ReduceMotion } from 'react-native-reanimated';

import { FocusedStatusBar } from '@/components/ui/focused-status-bar';
import { GlassPill } from '@/components/ui/glass-pill';
import { spacing } from '@/constants/theme';
import { BrandMark } from '@/features/home/brand-mark';
import { SignInForm } from '@/features/sign-in/sign-in-form';
import { SignInPhoto, usePhotoCaption } from '@/features/sign-in/sign-in-photo';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';
import { getLatestWins, type Win } from '@/lib/data/wins';

type Props = {
  onClose: () => void;
  /** What Sign in does with the typed details. Left out, the button does nothing. */
  onSubmit?: (email: string, password: string) => void;
  busy?: boolean;
  /** Why the last try did not work, already translated. */
  error?: string;
};

/**
 * Sign in, full screen: the photo of the latest win, with the form in a solid card.
 * A tablet held sideways shows the photo on one side and the form on the other.
 */
export function SignInScreen(props: Props) {
  const { width, height } = useWindowDimensions();
  const { isWide } = useScreenSize();
  const win = getLatestWins(1)[0];

  if (!win) return null;
  return (
    <>
      {/* White clock and battery over the dark photo. It goes away with Sign in, so the next page sets its own. */}
      <FocusedStatusBar style="light" />
      {isWide && width > height ? (
        <SideBySide win={win} {...props} />
      ) : (
        <OverPhoto win={win} {...props} />
      )}
    </>
  );
}

// iPhone says before the keyboard moves, so the words fade with it; Android only says after.
const KEYBOARD_SHOWS = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
const KEYBOARD_HIDES = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
// About as long as the keyboard takes to slide, so the words go as it comes.
const KEYBOARD_FADE_MS = 200;

/**
 * While the keyboard is open, the form slides up so the password box and Sign in stay in view.
 * iPhone only makes room under the form; it does not move a form that already fits on screen.
 */
function useKeepFormAboveKeyboard() {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  useEffect(() => {
    const listeners = [
      Keyboard.addListener(KEYBOARD_SHOWS, () => setKeyboardOpen(true)),
      Keyboard.addListener(KEYBOARD_HIDES, () => setKeyboardOpen(false)),
      Keyboard.addListener('keyboardDidShow', () =>
        scrollRef.current?.scrollToEnd({ animated: true }),
      ),
      // When the keyboard closes, the form goes back to its place under the photo's words.
      Keyboard.addListener('keyboardDidHide', () =>
        scrollRef.current?.scrollTo({ y: 0, animated: true }),
      ),
    ];
    return () => listeners.forEach((listener) => listener.remove());
  }, []);
  return { scrollRef, keyboardOpen };
}

/** The win line, "Welcome back" and the line under it, over the photo. */
function PhotoHeading({ caption }: { caption: string }) {
  const { t } = useTranslation();
  return (
    <Animated.View
      entering={FadeIn.duration(KEYBOARD_FADE_MS).reduceMotion(ReduceMotion.System)}
      exiting={FadeOut.duration(KEYBOARD_FADE_MS).reduceMotion(ReduceMotion.System)}
      className="gap-sm px-xs"
    >
      <Text className="opacity-90 text-eyebrow uppercase tracking-widest text-hero-text">
        {caption}
      </Text>
      <Text
        accessibilityRole="header"
        className="font-display text-hero text-hero-text tablet:text-hero-lg"
      >
        {t('signIn.welcome')}
      </Text>
      <Text className="opacity-90 text-body text-hero-text">{t('signIn.subtitle')}</Text>
    </Animated.View>
  );
}

/** Phones and upright tablets: the form sits low over a photo that fills the screen. */
function OverPhoto({ win, onClose, onSubmit, busy, error }: Props & { win: Win }) {
  const { t } = useTranslation();
  const caption = usePhotoCaption(win);
  const { scrollRef, keyboardOpen } = useKeepFormAboveKeyboard();
  const topBar = useSafePadding({ top: spacing.md, side: spacing.edge });
  const scroll = useSafePadding({ bottom: spacing.lg, side: spacing.md });
  // Measured, not guessed, so the page starts below the logo and Close with any notch or text size.
  const [topBarHeight, setTopBarHeight] = useState(0);

  return (
    <View className="flex-1 bg-hero-scrim">
      <SignInPhoto win={win} />
      {/* iPhone makes room under the form by itself; Android draws under the keyboard, so the
          page shrinks above it there. */}
      <KeyboardAvoidingView
        className="flex-1"
        style={{ paddingTop: topBarHeight }}
        behavior={Platform.OS === 'android' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerClassName="grow justify-end items-center"
          contentContainerStyle={{ ...scroll, paddingTop: spacing.lg }}
        >
          <View className="w-full max-w-form gap-lg">
            {/* While typing only the card shows, so nothing slides up to the logo and Close. */}
            {keyboardOpen ? null : <PhotoHeading caption={caption} />}
            <View className="rounded-hero bg-surface p-edge">
              <SignInForm onSubmit={onSubmit} busy={busy} error={error} />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <View
        pointerEvents="box-none"
        className="absolute flex-row items-center justify-between"
        style={[{ top: 0, left: 0, right: 0 }, topBar]}
        onLayout={(event) => setTopBarHeight(event.nativeEvent.layout.height)}
      >
        <BrandMark />
        <GlassPill
          onPhoto
          label={t('signIn.close')}
          title={t('signIn.close')}
          icon={{ ios: 'xmark', android: 'close' }}
          onPress={onClose}
        />
      </View>
    </View>
  );
}

/** A tablet held sideways: the photo on one side, the form on a plain page beside it. */
function SideBySide({ win, onClose, onSubmit, busy, error }: Props & { win: Win }) {
  const { t } = useTranslation();
  const caption = usePhotoCaption(win);
  const photoPad = useSafePadding({ top: spacing.xl, bottom: spacing.xl, side: spacing.xl });
  const formPad = useSafePadding({ top: spacing.xl, bottom: spacing.xl, side: spacing.xl });

  return (
    <View className="flex-1 flex-row bg-background">
      <View className="flex-1 justify-between" style={{ ...photoPad, paddingEnd: spacing.xl }}>
        <SignInPhoto win={win} />
        <BrandMark />
        <Text className="text-label text-hero-text">{caption}</Text>
      </View>
      <View className="flex-1" style={{ ...formPad, paddingStart: spacing.xl }}>
        <View className="items-end">
          <GlassPill
            label={t('signIn.close')}
            title={t('signIn.close')}
            icon={{ ios: 'xmark', android: 'close' }}
            onPress={onClose}
          />
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerClassName="grow justify-center items-center"
        >
          <View className="w-full max-w-form gap-lg">
            <View className="gap-sm">
              <Text
                accessibilityRole="header"
                className="font-display text-hero-lg text-foreground"
              >
                {t('signIn.welcome')}
              </Text>
              <Text className="text-body text-muted">{t('signIn.subtitle')}</Text>
            </View>
            <SignInForm onSubmit={onSubmit} busy={busy} error={error} />
          </View>
        </ScrollView>
      </View>
    </View>
  );
}
