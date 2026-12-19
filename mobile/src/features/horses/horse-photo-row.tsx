import { Image } from 'expo-image';
import { Pressable, Text, View } from 'react-native';

import { AvatarPhoto } from '@/components/ui/avatar-photo';
import { Icon } from '@/components/ui/icon';
import { useTheme } from '@/hooks/use-theme';
import { usePhotoPicker } from '@/hooks/use-photo-picker';
import { useWorkingPhoto } from '@/hooks/use-working-photo';
import { useTranslation } from '@/i18n';
import {
  canRemovePhoto,
  choiceAfterRemove,
  type PhotoChoice,
  photoShown,
} from '@/lib/photo-choice';

// The canvas draws the horse's photo spot 72 across with 20 corners.
const THUMB = 72;
const CORNER = 20;

type HorsePhotoRowProps = {
  /** The photo link the horse already has, when it has one. */
  kept: string | undefined;
  choice: PhotoChoice;
  onChoice: (choice: PhotoChoice) => void;
};

/**
 * The photo spot at the top of Add horse and Edit horse: a dashed box with Add photo, or the photo
 * with Change photo and Remove photo. Nothing is sent until the form is saved.
 */
export function HorsePhotoRow({ kept, choice, onChoice }: HorsePhotoRowProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const pick = usePhotoPicker([1, 1], (photo) => onChoice({ kind: 'set', photo }));
  const shown = photoShown(kept, choice);

  if (shown.kind === 'none') {
    return (
      <Pressable
        testID="horse-photo-add"
        accessibilityRole="button"
        onPress={pick}
        className="flex-row items-center gap-md active:opacity-70"
      >
        <View
          className="items-center justify-center border border-dashed border-border bg-field"
          style={{ width: THUMB, height: THUMB, borderRadius: CORNER }}
        >
          <Icon name="camera" size={28} color={theme.primary} />
        </View>
        <Text className="text-body font-semibold text-primary">{t('photo.add')}</Text>
      </Pressable>
    );
  }
  return (
    <View className="flex-row items-center gap-md">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('photo.change')}
        onPress={pick}
        className="overflow-hidden active:opacity-70"
        style={{ width: THUMB, height: THUMB, borderRadius: CORNER }}
      >
        <Thumb shown={shown} />
      </Pressable>
      <View className="gap-sm">
        <Pressable
          testID="horse-photo-change"
          accessibilityRole="button"
          onPress={pick}
          className="min-h-touch justify-center active:opacity-70"
        >
          <Text className="text-label font-semibold text-primary">{t('photo.change')}</Text>
        </Pressable>
        {canRemovePhoto(kept, choice) ? (
          <Pressable
            testID="horse-photo-remove"
            accessibilityRole="button"
            onPress={() => onChoice(choiceAfterRemove(kept))}
            className="min-h-touch justify-center active:opacity-70"
          >
            <Text className="text-label font-semibold text-muted">{t('photo.remove')}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/** The photo in its spot: the new one from the phone, or the kept one (a failed one shows the cream tile). */
function Thumb({ shown }: { shown: Exclude<ReturnType<typeof photoShown>, { kind: 'none' }> }) {
  const kept = useWorkingPhoto(shown.kind === 'kept' ? shown.url : undefined);
  if (shown.kind === 'picked') {
    return (
      <Image
        source={{ uri: shown.uri }}
        accessible={false}
        style={{ width: THUMB, height: THUMB }}
      />
    );
  }
  if (!kept.url) return <View className="flex-1 bg-hero-logo-tile" />;
  return (
    <AvatarPhoto
      url={kept.url}
      width={THUMB}
      height={THUMB}
      corner={CORNER}
      onError={kept.onError}
    />
  );
}
