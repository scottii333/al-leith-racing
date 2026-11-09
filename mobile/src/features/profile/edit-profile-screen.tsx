import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassPill } from '@/components/ui/glass-pill';
import { size, spacing } from '@/constants/theme';
import { TrainerPhoto } from '@/features/team/trainer-photo';
import { useTheme } from '@/hooks/use-theme';
import { getAllPosts } from '@/features/post/all-posts';
import { useTranslation } from '@/i18n';
import { getPerson, SAMPLE_SIGNED_IN } from '@/lib/data/community';
import { getAllWins } from '@/lib/data/wins';
import { type PickedPhoto, pickPhoto } from '@/lib/pick-photo';

import { buildProfile } from './profile-data';

/** A bio stays short, as on Instagram (150 letters). The server checks the same limit. */
export const BIO_MAX = 150;
const AVATAR = size.thumbLarge;

/**
 * Edit profile: a member may change their own profile photo, cover photo and bio. Their name and
 * horses are set by Al Leith Racing. Saving needs our server, so for now Save says so.
 */
export function EditProfileScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const person = getPerson(SAMPLE_SIGNED_IN);
  const key = person?.member.key ?? SAMPLE_SIGNED_IN;
  const [bio, setBio] = useState(() => t(`team.members.${key}.bio`).slice(0, BIO_MAX));
  const [photo, setPhoto] = useState<PickedPhoto>();
  const [cover, setCover] = useState<PickedPhoto>();
  const save = () =>
    Alert.alert(t('profile.edit.notSaved'), undefined, [
      { text: t('profile.edit.ok'), onPress: () => router.back() },
    ]);

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-sm py-sm">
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
        <CoverPicker picked={cover} onPicked={setCover} personKey={key} />
        <View className="items-center gap-sm" style={{ marginTop: -AVATAR / 2 - spacing.lg }}>
          <View className="rounded-full bg-background p-xs">
            {photo ? (
              <Image
                source={{ uri: photo.uri }}
                style={{ width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2 }}
              />
            ) : person ? (
              <TrainerPhoto member={person.member} size={AVATAR} corner={AVATAR / 2} />
            ) : null}
          </View>
          <PickButton label={t('profile.edit.changePhoto')} aspect={[1, 1]} onPicked={setPhoto} />
        </View>
        <View className="gap-lg self-center px-md tablet:max-w-form" style={{ width: '100%' }}>
          <NameLine personKey={key} />
          <BioField value={bio} onChange={setBio} />
        </View>
      </ScrollView>
    </View>
  );
}

function CoverPicker({
  picked,
  onPicked,
  personKey,
}: {
  picked?: PickedPhoto;
  onPicked: (photo: PickedPhoto) => void;
  personKey: string;
}) {
  const { t } = useTranslation();
  const person = getPerson(personKey);
  const current = person ? buildProfile(person, getAllPosts(), getAllWins()).cover : undefined;
  const source = picked ? { uri: picked.uri } : current;
  return (
    <View
      className="w-full items-center justify-center bg-tint"
      style={{ height: size.storyPhoto }}
    >
      {source ? <Image source={source} contentFit="cover" style={StyleSheet.absoluteFill} /> : null}
      <PickButton
        label={t('profile.edit.changeCover')}
        aspect={[16, 9]}
        onPicked={onPicked}
        onPhoto={source !== undefined}
      />
    </View>
  );
}

type PickButtonProps = {
  label: string;
  aspect: [number, number];
  onPicked: (photo: PickedPhoto) => void;
  onPhoto?: boolean;
};

/** Opens the phone's photo picker and checks the photo; a problem is explained, never ignored. */
function PickButton({ label, aspect, onPicked, onPhoto = false }: PickButtonProps) {
  const { t } = useTranslation();
  const choose = async () => {
    try {
      const result = await pickPhoto(aspect);
      if (!result) return;
      if (result.ok) onPicked(result.photo);
      else Alert.alert(t(`profile.edit.${result.problem}`));
    } catch {
      Alert.alert(t('profile.edit.pickFailed'));
    }
  };
  return <GlassPill label={label} title={label} onPhoto={onPhoto} onPress={() => void choose()} />;
}

/** The name, which only Al Leith Racing can change, with a note that says so. */
function NameLine({ personKey }: { personKey: string }) {
  const { t, tIfPresent } = useTranslation();
  return (
    <View className="gap-xs">
      <Text className="text-label text-muted">{t('profile.edit.name')}</Text>
      <Text className="text-body text-foreground">
        {tIfPresent(`team.members.${personKey}.name`)}
      </Text>
      <Text className="text-caption text-muted">{t('profile.edit.nameLocked')}</Text>
    </View>
  );
}

function BioField({ value, onChange }: { value: string; onChange: (text: string) => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View className="gap-xs">
      <Text className="text-label text-foreground">{t('profile.edit.bio')}</Text>
      <TextInput
        accessibilityLabel={t('profile.edit.bio')}
        value={value}
        onChangeText={onChange}
        maxLength={BIO_MAX}
        multiline
        placeholderTextColor={theme.muted}
        className="min-h-control rounded-card border border-border px-md py-compact text-body text-foreground"
        style={{ minHeight: size.thumbLarge, textAlignVertical: 'top' }}
      />
      <Text className="self-end text-caption text-muted">
        {t('profile.edit.bioCount', { used: String(value.length), max: String(BIO_MAX) })}
      </Text>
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
