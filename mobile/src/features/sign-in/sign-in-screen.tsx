import type { ReactNode } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { GlassPill } from '@/components/ui/glass-pill';
import { size, spacing } from '@/constants/theme';
import { BrandMark } from '@/features/home/brand-mark';
import { SignInForm } from '@/features/sign-in/sign-in-form';
import { SignInPhoto, usePhotoCaption } from '@/features/sign-in/sign-in-photo';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';
import { getLatestWins, type Win } from '@/lib/data/wins';

type Props = {
  onClose: () => void;
  /** What the Sign in button does. Left out, the button does nothing yet. */
  onSubmit?: () => void;
  /** Shown above the Sign in button: the development build's "Sign in as" choice. */
  extra?: ReactNode;
};

/**
 * Sign in, full screen: the photo of the latest win, with the form in a solid card.
 * A tablet held sideways shows the photo on one side and the form on the other.
 */
export function SignInScreen({ onClose, onSubmit, extra }: Props) {
  const { width, height } = useWindowDimensions();
  const { isWide } = useScreenSize();
  const win = getLatestWins(1)[0];

  if (!win) return null;
  return isWide && width > height ? (
    <SideBySide win={win} onClose={onClose} onSubmit={onSubmit} extra={extra} />
  ) : (
    <OverPhoto win={win} onClose={onClose} onSubmit={onSubmit} extra={extra} />
  );
}

/** Phones and upright tablets: the form sits low over a photo that fills the screen. */
function OverPhoto({ win, onClose, onSubmit, extra }: Props & { win: Win }) {
  const { t } = useTranslation();
  const caption = usePhotoCaption(win);
  const topBar = useSafePadding({ top: spacing.md, side: spacing.edge });
  // The words scroll up under the top bar when the keyboard opens, never over its buttons.
  const scroll = useSafePadding({
    top: spacing.md + size.control + spacing.lg,
    bottom: spacing.lg,
    side: spacing.md,
  });

  return (
    <View className="flex-1 bg-hero-scrim">
      <SignInPhoto win={win} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerClassName="grow justify-end items-center"
        contentContainerStyle={scroll}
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
            <Text className="opacity-90 text-body text-hero-text">{t('signIn.subtitle')}</Text>
          </View>
          <View className="rounded-hero bg-surface p-edge">
            <SignInForm onSubmit={onSubmit} extra={extra} />
          </View>
        </View>
      </ScrollView>
      <View
        pointerEvents="box-none"
        className="absolute flex-row items-center justify-between"
        style={[{ top: 0, left: 0, right: 0 }, topBar]}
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
function SideBySide({ win, onClose, onSubmit, extra }: Props & { win: Win }) {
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
            <SignInForm onSubmit={onSubmit} extra={extra} />
          </View>
        </ScrollView>
      </View>
    </View>
  );
}
