import { type ReactNode, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  type ScrollViewInstance,
  Text,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeOut, ReduceMotion } from 'react-native-reanimated';

import { Eyebrow } from '@/components/ui/eyebrow';
import { FocusedStatusBar } from '@/components/ui/focused-status-bar';
import { GlassPill } from '@/components/ui/glass-pill';
import { spacing } from '@/constants/theme';
import { BrandMark } from '@/features/home/brand-mark';
import type { PublicWin } from '@/features/public-content/public-views';
import { latestPhotoWin } from '@/features/public-content/select-public';
import { usePublicContent } from '@/features/public-content/use-public-content';
import { SignInPhoto, usePhotoCaption } from '@/features/sign-in/sign-in-photo';
import { backOnce } from '@/hooks/use-back';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';

type Props = {
  onClose: () => void;
  /** The heading and the line under it, already translated. */
  title: string;
  subtitle: string;
  /** The form inside the card: Sign in, or Set your password after an invite. */
  children: ReactNode;
};

/**
 * Sign in and its next steps, full screen: the photo of the latest win that has one, with the form in a solid
 * card.
 */
export function SignInScreen(props: Props) {
  const win = latestPhotoWin(usePublicContent().wins);

  return (
    <>
      {/* White clock and battery over the dark photo. It goes away with Sign in, so the next page sets its own. */}
      <FocusedStatusBar style="light" />
      <OverPhoto win={win} {...props} />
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

/** The win line, the heading and the line under it, over the photo. */
function PhotoHeading({
  caption,
  title,
  subtitle,
}: {
  caption?: string;
  title: string;
  subtitle: string;
}) {
  return (
    <Animated.View
      entering={FadeIn.duration(KEYBOARD_FADE_MS).reduceMotion(ReduceMotion.System)}
      exiting={FadeOut.duration(KEYBOARD_FADE_MS).reduceMotion(ReduceMotion.System)}
      className="gap-sm px-xs"
    >
      {caption ? <Eyebrow className="text-eyebrow text-hero-text">{caption}</Eyebrow> : null}
      <Text accessibilityRole="header" className="font-display text-hero text-hero-text">
        {title}
      </Text>
      <Text className="text-body text-hero-text">{subtitle}</Text>
    </Animated.View>
  );
}

/** The form sits low over a photo that fills the screen; with no win it is the dark page, never a blank one. */
function OverPhoto({ win, onClose, title, subtitle, children }: Props & { win?: PublicWin }) {
  const { t } = useTranslation();
  const caption = usePhotoCaption(win);
  const { scrollRef, keyboardOpen } = useKeepFormAboveKeyboard();
  const topBar = useSafePadding({ top: spacing.md, side: spacing.edge });
  const scroll = useSafePadding({ bottom: spacing.lg, side: spacing.md });
  // Measured, not guessed, so the page starts below the logo and Close with any notch or text size.
  const [topBarHeight, setTopBarHeight] = useState(0);

  return (
    <View className="flex-1 bg-hero-scrim">
      {win ? <SignInPhoto win={win} /> : null}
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
            {/* The words wait until the page has its place under the top bar, else they can stay behind
                while fading in, under the card. While typing only the card shows. */}
            {keyboardOpen || topBarHeight === 0 ? null : (
              <PhotoHeading caption={caption} title={title} subtitle={subtitle} />
            )}
            <View className="rounded-hero bg-surface p-edge">{children}</View>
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
          icon="close"
          onPress={backOnce(onClose)}
        />
      </View>
    </View>
  );
}
