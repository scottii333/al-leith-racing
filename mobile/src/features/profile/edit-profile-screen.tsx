import { Image } from 'expo-image';
import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { GlassPill } from '@/components/ui/glass-pill';
import { SAVE_PROBLEM_WORDS } from '@/components/ui/save-problem-text';
import { size, spacing } from '@/constants/theme';
import { backOnce } from '@/hooks/use-back';
import { usePhotoPicker } from '@/hooks/use-photo-picker';
import { useHeldSave } from '@/hooks/use-close-page';
import { useSheetBottom } from '@/hooks/use-sheet-bottom';
import { useSheetTop } from '@/hooks/use-sheet-top';
import { useTranslation } from '@/i18n';
import { useChangeOwnPhoto } from '@/lib/change-photo';
import {
  canRemovePhoto,
  choiceAfterRemove,
  hasPhotoChange,
  type PhotoChoice,
  photoShown,
} from '@/lib/photo-choice';
import { useSession } from '@/lib/session';

import { SignedInAvatar } from './signed-in-avatar';
import { useSignedInName } from './use-signed-in-name';

const AVATAR = size.thumbLarge;

/**
 * Edit profile changes only the photo: the name is set by Al Leith Racing, there is no bio
 * (decision 0027) and no cover (decision 0038). Save sends a chosen or removed photo (rule R29).
 */
export function EditProfileScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const bottom = useSheetBottom();
  const top = useSheetTop(spacing.sm);
  const name = useSignedInName();
  const kept = useSession()?.photoUrl;
  const [choice, setChoice] = useState<PhotoChoice>();
  const change = useChangeOwnPhoto();
  const save = async (leave: () => void) => {
    if (!hasPhotoChange(choice)) return leave();
    const result = await change(choice);
    if (typeof result !== 'string' || result === 'removed') return leave();
    // The canvas shows a failed photo as the phone's own alert, like a photo that is too big.
    Alert.alert(result === 'upload-failed' ? t('photo.notSent') : t(SAVE_PROBLEM_WORDS[result]));
  };
  const pickPhoto = usePhotoPicker((photo) => setChoice({ kind: 'set', photo }));
  const { busy, press: pressSave } = useHeldSave('account', save);

  return (
    <View className="flex-1 bg-background">
      {/* Holds the swipe-down while saving, like Cancel, so a result is never lost. */}
      <Stack.Screen options={{ gestureEnabled: !busy }} />
      <View className="flex-row items-center px-sm py-sm" style={top}>
        <View className="flex-1 items-start">
          <TextButton
            label={t('profile.edit.cancel')}
            disabled={busy}
            onPress={backOnce(() => router.back())}
          />
        </View>
        <Text accessibilityRole="header" className="text-label font-semibold text-foreground">
          {t('profile.edit.title')}
        </Text>
        <View className="flex-1 items-end">
          <TextButton
            testID="edit-profile-save"
            label={t('profile.edit.save')}
            strong
            disabled={busy}
            onPress={pressSave}
          />
        </View>
      </View>
      <ScrollView
        contentContainerClassName="gap-lg"
        contentContainerStyle={{ paddingBottom: bottom }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="mt-md items-center gap-sm">
          <Avatar kept={kept} choice={choice} />
          <GlassPill
            testID="edit-profile-change-photo"
            label={t('profile.edit.changePhoto')}
            title={t('profile.edit.changePhoto')}
            onPress={pickPhoto}
          />
          {canRemovePhoto(kept, choice) ? (
            <TextButton
              testID="edit-profile-remove-photo"
              label={t('photo.remove')}
              onPress={() => setChoice(choiceAfterRemove(kept))}
            />
          ) : null}
        </View>
        <View className="gap-lg self-center px-md" style={{ width: '100%' }}>
          <NameLine name={name} />
        </View>
      </ScrollView>
    </View>
  );
}

/** The big photo: the one just chosen, the one kept, or the logo when there is none. */
function Avatar({ kept, choice }: { kept: string | undefined; choice: PhotoChoice }) {
  const shown = photoShown(kept, choice);
  if (shown.kind === 'picked') {
    return (
      <Image
        source={{ uri: shown.uri }}
        accessible={false}
        style={{ width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2 }}
      />
    );
  }
  return <SignedInAvatar size={AVATAR} withPhoto={shown.kind === 'kept'} />;
}

/** The name, which only Al Leith Racing can change, with a note that says so. */
function NameLine({ name }: { name: string }) {
  const { t } = useTranslation();
  return (
    <View className="gap-xs">
      <Text className="text-label text-muted">{t('profile.edit.name')}</Text>
      <Text className="text-body text-foreground">{name}</Text>
      <Text className="text-caption text-muted">{t('profile.edit.nameLocked')}</Text>
    </View>
  );
}

type TextButtonProps = {
  label: string;
  onPress: () => void;
  strong?: boolean;
  disabled?: boolean;
  testID?: string;
};

function TextButton({ label, onPress, strong = false, disabled = false, testID }: TextButtonProps) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-touch min-w-touch justify-center px-sm active:opacity-70 ${disabled ? 'opacity-40' : ''}`}
    >
      <Text className={`text-label text-primary ${strong ? 'font-semibold' : ''}`}>{label}</Text>
    </Pressable>
  );
}
