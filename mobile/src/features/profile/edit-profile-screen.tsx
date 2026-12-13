import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassPill } from '@/components/ui/glass-pill';
import { size, spacing } from '@/constants/theme';
import { usePressOnce } from '@/hooks/use-press-once';
import { useSheetTop } from '@/hooks/use-sheet-top';
import { useTranslation } from '@/i18n';
import { type PickedPhoto, pickPhoto } from '@/lib/pick-photo';

import { SignedInAvatar } from './signed-in-avatar';
import { useSignedInName } from './use-signed-in-name';

const AVATAR = size.thumbLarge;

/**
 * Edit profile changes only the photo: the name is set by Al Leith Racing, there is no bio
 * (decision 0027) and no cover (decision 0038). Saving needs our server, so Save says so.
 */
export function EditProfileScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const top = useSheetTop(spacing.sm);
  const name = useSignedInName();
  const [photo, setPhoto] = useState<PickedPhoto>();
  const save = () =>
    Alert.alert(t('profile.edit.notSaved'), undefined, [
      { text: t('profile.edit.ok'), onPress: () => router.back() },
    ]);

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-sm py-sm" style={top}>
        <TextButton label={t('profile.edit.cancel')} onPress={() => router.back()} />
        <Text accessibilityRole="header" className="text-label font-semibold text-foreground">
          {t('profile.edit.title')}
        </Text>
        <TextButton label={t('profile.edit.save')} strong onPress={save} />
      </View>
      <ScrollView
        contentContainerClassName="gap-lg"
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="mt-md items-center gap-sm">
          {photo ? (
            <Image
              source={{ uri: photo.uri }}
              style={{ width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2 }}
            />
          ) : (
            <SignedInAvatar size={AVATAR} />
          )}
          <PickButton label={t('profile.edit.changePhoto')} onPicked={setPhoto} />
        </View>
        <View className="gap-lg self-center px-md tablet:max-w-form" style={{ width: '100%' }}>
          <NameLine name={name} />
        </View>
      </ScrollView>
    </View>
  );
}

type PickButtonProps = { label: string; onPicked: (photo: PickedPhoto) => void };

/** Opens the phone's photo picker and checks the photo; a problem is explained, never ignored. */
function PickButton({ label, onPicked }: PickButtonProps) {
  const { t } = useTranslation();
  const choose = async () => {
    try {
      const result = await pickPhoto([1, 1]);
      if (!result) return;
      if (result.ok) onPicked(result.photo);
      else Alert.alert(t(`profile.edit.${result.problem}`));
    } catch {
      Alert.alert(t('profile.edit.pickFailed'));
    }
  };
  // The picker only opens once, even if the button is tapped twice.
  const { press } = usePressOnce(choose);
  return <GlassPill label={label} title={label} onPress={press} />;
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

function TextButton({
  label,
  onPress,
  strong = false,
}: {
  label: string;
  onPress: () => void;
  strong?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-touch min-w-touch justify-center px-sm active:opacity-70"
    >
      <Text className={`text-label text-primary ${strong ? 'font-semibold' : ''}`}>{label}</Text>
    </Pressable>
  );
}
