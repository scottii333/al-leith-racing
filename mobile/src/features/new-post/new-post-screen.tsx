import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FormScroll } from '@/components/ui/form-scroll';
import { size, spacing } from '@/constants/theme';
import { useTranslation } from '@/i18n';
import { usePressOnce } from '@/hooks/use-press-once';
import { useScreenSize } from '@/hooks/use-screen-size';
import type { Feeling } from '@/lib/data/update-feelings';
import { type EditMedia, isKept } from '@/lib/edit-update';
import type { PickedMedia } from '@/lib/pick-photo';
import { postsUpdates, useSession } from '@/lib/session';

import { DescriptionField } from './description-field';
import { FeelingField } from './feeling-field';
import { HorseField } from './horse-field';
import { NewPostHeader } from './new-post-header';
import { MediaPicker } from './media-picker';
import { PostProblemText } from './post-problem-text';
import { usePostUpdate } from './use-post-update';

/**
 * The + in a trainer's menu: photos or videos, an optional horse and feeling, and a description, seen only by members.
 * Post sends each file to storage, then makes the update; a failure keeps everything for another try.
 */
export function NewPostScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isTablet } = useScreenSize();
  const [media, setMedia] = useState<EditMedia[]>([]);
  const [horse, setHorse] = useState<string>();
  const [feeling, setFeeling] = useState<Feeling>();
  const [description, setDescription] = useState('');
  // An update holds photos or videos (rule R4), so words alone are not enough to post.
  const ready = media.length > 0;
  const session = useSession();
  const posting = usePostUpdate(() => router.back());
  const post = usePressOnce(() =>
    posting.post({
      media: media.filter((item): item is PickedMedia => !isKept(item)),
      horseId: horse,
      feeling,
      description: description.trim() || undefined,
    }),
  );

  // Only trainers post (rule R4); anyone else who reaches this page by a link goes back to Updates.
  if (!session || !postsUpdates(session)) return <Redirect href="/members/home" />;

  return (
    <View className="flex-1 bg-background">
      <NewPostHeader
        title={t('newPost.title')}
        action={t('newPost.post')}
        submitId="new-post-submit"
        ready={ready}
        busy={post.busy}
        onCancel={() => router.back()}
        onSubmit={post.press}
      />
      <FormScroll
        contentContainerClassName={`gap-lg self-center px-md pt-sm tablet:max-w-form ${post.busy ? 'opacity-70' : ''}`}
        pointerEvents={post.busy ? 'none' : 'auto'}
        contentContainerStyle={{ width: '100%', paddingBottom: insets.bottom + spacing.xl }}
      >
        <PostProblemText problem={posting.problem} />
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
