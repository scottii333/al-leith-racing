import { Image } from 'expo-image';
import { useState } from 'react';
import { type AccessibilityActionEvent, Pressable, Text, View } from 'react-native';

import { AvatarPhoto } from '@/components/ui/avatar-photo';
import { Button } from '@/components/ui/button';
import { ErrorText } from '@/components/ui/error-text';
import { Icon } from '@/components/ui/icon';
import { palette, withAlpha } from '@/constants/theme';
import { useWorkingPhoto } from '@/hooks/use-working-photo';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

import type { PhotoState } from './use-win-photo';

// The canvas draws the photo as wide as the form, 208 high with 20 corners, and the focus ring 36 across.
const HEIGHT = 208;
const CORNER = 20;
const RING = 36;
const DOT = 6;
const STEP = 10;
const SCRIM = withAlpha(palette.light['hero-scrim'], 0.55);

type WinPhotoProps = {
  /** The photo link the win already has. */
  url: string | undefined;
  /** A photo chosen on this phone and not sent yet (Add win). */
  pickedUri?: string;
  state: PhotoState;
  /** Where the photo is centred, 0 to 100; left out for a photo with no focus (the news photo). */
  focus?: number;
  onFocus?: (x: number) => void;
  onPick: () => void;
  onRetry: () => void;
};

/** One photo of a win: the picture with its focus ring, Change photo, and why a send did not work. */
export function WinPhoto(props: WinPhotoProps) {
  const { t } = useTranslation();
  const { url, pickedUri, state, onPick, onRetry } = props;
  if (!url && !pickedUri) {
    return (
      <View className="items-center gap-sm rounded-card border border-dashed border-border bg-field py-lg">
        <Text className="text-body text-muted">{t('adminContent.wins.noPhoto')}</Text>
        <Button title={t('photo.add')} onPress={onPick} />
      </View>
    );
  }
  const sending = state === 'sending';
  return (
    <View className="gap-sm">
      <Picture {...props} />
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: sending }}
        disabled={sending}
        onPress={onPick}
        className={`min-h-control flex-row items-center justify-center gap-sm rounded-full border border-primary active:opacity-70 ${sending ? 'opacity-40' : ''}`}
      >
        <ChangeIcon />
        <Text className="text-label font-semibold text-primary">{t('photo.change')}</Text>
      </Pressable>
      {state === 'failed' ? (
        <View className="flex-row items-center gap-sm">
          <View className="flex-1">
            <ErrorText text={t('adminContent.wins.photoFailed')} />
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={onRetry}
            className="min-h-touch justify-center rounded-full border border-primary px-md active:opacity-70"
          >
            <Text className="text-label font-semibold text-primary">
              {t('adminContent.wins.tryAgain')}
            </Text>
          </Pressable>
        </View>
      ) : null}
      {state === 'daily-files' ? <ErrorText text={t('saveProblem.dailyFiles')} /> : null}
      {state === 'alt' ? <ErrorText text={t('adminContent.problems.altRequired')} /> : null}
    </View>
  );
}

function ChangeIcon() {
  const theme = useTheme();
  return <Icon name="camera" size={18} color={theme.primary} />;
}

function Picture({ url, pickedUri, state, focus, onFocus }: WinPhotoProps) {
  const { t } = useTranslation();
  const [width, setWidth] = useState(0);
  const working = useWorkingPhoto(url);
  const percent = focus ?? 50;
  const move = (by: number) => onFocus?.(Math.min(100, Math.max(0, percent + by)));
  const onAction = (event: AccessibilityActionEvent) =>
    move(event.nativeEvent.actionName === 'increment' ? STEP : -STEP);
  return (
    <Pressable
      disabled={!onFocus}
      accessibilityRole={onFocus ? 'adjustable' : 'image'}
      accessibilityLabel={
        onFocus ? t('adminContent.wins.focusLabel', { percent: String(percent) }) : undefined
      }
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={onAction}
      onPress={(event) => {
        if (width > 0)
          onFocus?.(
            Math.round(Math.min(1, Math.max(0, event.nativeEvent.locationX / width)) * 100),
          );
      }}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      className="overflow-hidden"
      style={{ height: HEIGHT, borderRadius: CORNER }}
    >
      {pickedUri ? (
        <Image
          source={{ uri: pickedUri }}
          accessible={false}
          contentFit="cover"
          style={{ width: '100%', height: HEIGHT }}
        />
      ) : working.url ? (
        <AvatarPhoto
          url={working.url}
          width="100%"
          height={HEIGHT}
          corner={CORNER}
          onError={working.onError}
        />
      ) : (
        <View className="flex-1 bg-hero-logo-tile" />
      )}
      {state === 'sending' ? (
        <View
          className="absolute inset-0 items-center justify-center"
          style={{ backgroundColor: SCRIM }}
        >
          <Text className="text-label font-semibold text-hero-text">
            {t('adminContent.wins.sending')}
          </Text>
        </View>
      ) : null}
      {onFocus && width > 0 && state !== 'sending' ? (
        <FocusMark x={(width * percent) / 100} />
      ) : null}
    </Pressable>
  );
}

/** The ring where the photo is centred, with "Focus" in the corner. */
function FocusMark({ x }: { x: number }) {
  const { t } = useTranslation();
  return (
    <>
      <View
        pointerEvents="none"
        className="absolute items-center justify-center rounded-full border-2 border-hero-text"
        // Photo coordinates run from the left whatever the screen's language.
        style={{ left: x - RING / 2, top: (HEIGHT - RING) / 2, width: RING, height: RING }}
      >
        <View className="rounded-full bg-hero-text" style={{ width: DOT, height: DOT }} />
      </View>
      <View
        pointerEvents="none"
        className="absolute bottom-sm start-sm rounded-full px-sm py-xs"
        style={{ backgroundColor: SCRIM }}
      >
        <Text className="text-caption font-semibold text-hero-text">
          {t('adminContent.wins.focus')}
        </Text>
      </View>
    </>
  );
}
