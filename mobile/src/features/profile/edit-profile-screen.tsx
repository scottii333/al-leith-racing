import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ErrorText } from '@/components/ui/error-text';
import { GlassPill } from '@/components/ui/glass-pill';
import { SAVE_PROBLEM_WORDS } from '@/components/ui/save-problem-text';
import { size, spacing } from '@/constants/theme';
import { usePhotoPicker } from '@/hooks/use-photo-picker';
import { usePressOnce } from '@/hooks/use-press-once';
import { useSheetTop } from '@/hooks/use-sheet-top';
import { useTranslation } from '@/i18n';
import type { SaveProblem } from '@/lib/api/save-problem';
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
  const insets = useSafeAreaInsets();
  const top = useSheetTop(spacing.sm);
  const name = useSignedInName();
  const kept = useSession()?.photoUrl;
  const [choice, setChoice] = useState<PhotoChoice>();
  const [problem, setProblem] = useState<SaveProblem | 'upload-failed'>();
  const change = useChangeOwnPhoto();
  const save = async () => {
    if (!hasPhotoChange(choice)) return router.back();
    const result = await change(choice);
    if (typeof result !== 'string' || result === 'removed') return router.back();
    setProblem(result);
  };
  const pick = (next: PhotoChoice) => {
    setChoice(next);
    setProblem(undefined);
  };
  const pickPhoto = usePhotoPicker([1, 1], (photo) => pick({ kind: 'set', photo }));
  const { busy, press: pressSave } = usePressOnce(save);

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-sm py-sm" style={top}>
        <TextButton label={t('profile.edit.cancel')} onPress={() => router.back()} />
        <Text accessibilityRole="header" className="text-label font-semibold text-foreground">
          {t('profile.edit.title')}
        </Text>
        <TextButton
          testID="edit-profile-save"
          label={t('profile.edit.save')}
          strong
          disabled={busy}
          onPress={pressSave}
        />
      </View>
      <ScrollView
        contentContainerClassName="gap-lg"
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}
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
              onPress={() => pick(choiceAfterRemove(kept))}
            />
          ) : null}
          <ErrorText
            text={
              problem === 'upload-failed'
                ? t('photo.notSent')
                : problem
                  ? t(SAVE_PROBLEM_WORDS[problem])
                  : undefined
            }
          />
        </View>
        <View className="gap-lg self-center px-md tablet:max-w-form" style={{ width: '100%' }}>
          <NameLine name={name} />
        </View>
      </ScrollView>
    </View>
  );
}

/** The big photo: the one just chosen, the one kept, or the letters when there is none. */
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
