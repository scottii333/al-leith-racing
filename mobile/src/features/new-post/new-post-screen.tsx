import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fieldBoxClass, fieldBoxStyle } from '@/components/ui/field-box';
import { Icon } from '@/components/ui/icon';
import { multilineInputText, size, spacing } from '@/constants/theme';
import { usePressOnce } from '@/hooks/use-press-once';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useSheetTop } from '@/hooks/use-sheet-top';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { stableHorsesOf } from '@/lib/data/stable-horses';
import type { PickedMedia } from '@/lib/pick-photo';
import { ownTrainerId, postsUpdates, useSession } from '@/lib/session';

import { MediaPicker } from './media-picker';

/** The longest description, as on Instagram. Our server checks the same limit. */
export const DESCRIPTION_MAX = 2200;

/**
 * The + in a trainer's menu: a video, an optional horse and a description, seen only by members.
 * Sending needs our server, so for now Post says so.
 */
export function NewPostScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const top = useSheetTop(spacing.sm);
  const { isTablet } = useScreenSize();
  const [media, setMedia] = useState<PickedMedia[]>([]);
  const [horse, setHorse] = useState<string>();
  const [description, setDescription] = useState('');
  // An update is a video (rule R4), so words alone are not enough to post.
  const ready = media.length > 0;
  const session = useSession();
  const post = usePressOnce(() =>
    Alert.alert(t('common.notSent'), undefined, [
      { text: t('newPost.ok'), onPress: () => router.back() },
    ]),
  );

  // Only trainers post (rule R4); anyone else who reaches this page by a link goes back to Updates.
  if (!session || !postsUpdates(session)) return <Redirect href="/members/home" />;

  return (
    <KeyboardAvoidingView className="flex-1 bg-background" behavior="padding">
      <View className="flex-row items-center px-sm py-sm" style={top}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.back()}
          className="min-h-touch min-w-touch justify-center px-sm active:opacity-70"
        >
          <Text className="text-label text-primary">{t('newPost.cancel')}</Text>
        </Pressable>
        <Text
          accessibilityRole="header"
          className="flex-1 text-center text-label font-semibold text-foreground"
        >
          {t('newPost.title')}
        </Text>
        <Pressable
          testID="new-post-submit"
          accessibilityRole="button"
          accessibilityState={{ disabled: !ready }}
          disabled={!ready}
          onPress={post.press}
          className={`min-h-touch justify-center rounded-full bg-primary px-md active:opacity-70 ${ready ? 'opacity-100' : 'opacity-40'}`}
        >
          <Text className="text-label font-semibold text-on-primary">{t('newPost.post')}</Text>
        </Pressable>
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-lg self-center px-md pt-sm tablet:max-w-form"
        contentContainerStyle={{ width: '100%', paddingBottom: insets.bottom + spacing.xl }}
      >
        <MediaPicker
          media={media}
          onChange={setMedia}
          previewHeight={isTablet ? size.sheetPhoto : size.storyPhoto + spacing.xl}
        />
        <HorseChoice value={horse} onChange={setHorse} />
        <DescriptionField value={description} onChange={setDescription} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Optional: which of your horses the post is about. Tap again to untag. */
function HorseChoice({
  value,
  onChange,
}: {
  value: string | undefined;
  onChange: (key: string | undefined) => void;
}) {
  const { t } = useTranslation();
  const session = useSession();
  // Only trainers post; their own horses are offered.
  const trainer = session ? ownTrainerId(session) : undefined;
  const horses = trainer ? stableHorsesOf(trainer) : [];
  if (horses.length === 0) return null;
  return (
    <View className="gap-sm">
      <Text className="text-label text-muted">
        {t('newPost.horse')} <Text className="font-normal">{t('newPost.optional')}</Text>
      </Text>
      <View className="flex-row flex-wrap gap-sm">
        {horses.map((horse) => {
          const on = horse.key === value;
          return (
            <Pressable
              key={horse.key}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => onChange(on ? undefined : horse.key)}
              className={`min-h-touch justify-center rounded-full px-md active:opacity-70 ${on ? 'bg-foreground' : 'border border-hairline bg-surface'}`}
            >
              <Text className={`text-label ${on ? 'text-background' : 'text-foreground'}`}>
                {horse.name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function DescriptionField({
  value,
  onChange,
}: {
  value: string;
  onChange: (text: string) => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const box = { focused };
  return (
    <View className="gap-sm">
      <Text className="text-label text-muted">{t('newPost.description')}</Text>
      <TextInput
        testID="new-post-description"
        accessibilityLabel={t('newPost.description')}
        placeholder={t('newPost.placeholder')}
        placeholderTextColor={theme.muted}
        value={value}
        onChangeText={onChange}
        maxLength={DESCRIPTION_MAX}
        multiline
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className={`py-compact text-body text-foreground ${fieldBoxClass(box)}`}
        style={[
          multilineInputText,
          fieldBoxStyle(box, theme),
          { minHeight: size.thumbLarge + spacing.lg },
        ]}
      />
      <View className="flex-row items-center gap-xs">
        <Icon name="lock" size={12} color={theme.muted} />
        <Text className="text-caption text-muted">{t('newPost.membersOnly')}</Text>
      </View>
    </View>
  );
}
