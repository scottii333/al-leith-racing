import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FormScroll } from '@/components/ui/form-scroll';
import { size, spacing } from '@/constants/theme';
import { usePressOnce } from '@/hooks/use-press-once';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useSheetTop } from '@/hooks/use-sheet-top';
import { useTranslation } from '@/i18n';
import type { Feeling } from '@/lib/data/update-feelings';
import type { PickedMedia } from '@/lib/pick-photo';
import { postsUpdates, useSession } from '@/lib/session';

import { DescriptionField } from './description-field';
import { FeelingField } from './feeling-field';
import { HorseField } from './horse-field';
import { MediaPicker } from './media-picker';

/**
 * The + in a trainer's menu: photos or videos, an optional horse and feeling, and a description, seen only by members.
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
  const [feeling, setFeeling] = useState<Feeling>();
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
    <View className="flex-1 bg-background">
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
      <FormScroll
        contentContainerClassName="gap-lg self-center px-md pt-sm tablet:max-w-form"
        contentContainerStyle={{ width: '100%', paddingBottom: insets.bottom + spacing.xl }}
      >
        <MediaPicker
          media={media}
          onChange={setMedia}
          previewHeight={isTablet ? size.sheetPhoto : size.storyPhoto + spacing.xl}
        />
        <HorseField value={horse} onChange={setHorse} />
        <FeelingField value={feeling} onChange={setFeeling} />
        <DescriptionField value={description} onChange={setDescription} />
      </FormScroll>
    </View>
  );
}
