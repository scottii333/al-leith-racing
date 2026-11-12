import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassPill } from '@/components/ui/glass-pill';
import { size, spacing } from '@/constants/theme';
import { TrainerPhoto } from '@/features/team/trainer-photo';
import { getAllPosts } from '@/features/post/all-posts';
import { useSheetTop } from '@/hooks/use-sheet-top';
import { useTranslation } from '@/i18n';
import { getPerson } from '@/lib/data/community';
import { getStableHorses } from '@/lib/data/stable-horses';
import { getAllWins } from '@/lib/data/wins';
import { type PickedPhoto, pickPhoto } from '@/lib/pick-photo';
import { ownTrainerKey, useSession } from '@/lib/session';

import { buildProfile } from './profile-data';
import { useSignedInName } from './use-signed-in-name';

const AVATAR = size.thumbLarge;

/**
 * Edit profile, for whoever is signed in: their profile photo and cover photo. Their name is set
 * by Al Leith Racing, and there is no bio (decision 0027). Saving needs our server, so Save says so.
 */
export function EditProfileScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const top = useSheetTop(spacing.sm);
  const session = useSession();
  const trainer = session ? ownTrainerKey(session) : undefined;
  // A trainer is on the team; an owner or the admin has only the name the admin gave them.
  const person = trainer ? getPerson(trainer) : undefined;
  const key = person?.member.key ?? '';
  const name = useSignedInName();
  const [photo, setPhoto] = useState<PickedPhoto>();
  const [cover, setCover] = useState<PickedPhoto>();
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
          <NameLine name={name} />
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
  const current = person
    ? buildProfile(person, getAllPosts(), getAllWins(), getStableHorses()).cover
    : undefined;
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
