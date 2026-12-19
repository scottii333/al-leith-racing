import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FormScroll } from '@/components/ui/form-scroll';
import { PopupHost } from '@/components/ui/popup-host';
import { LoadProblem } from '@/components/ui/load-problem';
import { size, spacing } from '@/constants/theme';
import { DescriptionField } from '@/features/new-post/description-field';
import { FeelingField } from '@/features/new-post/feeling-field';
import { HorseField } from '@/features/new-post/horse-field';
import { MediaPicker } from '@/features/new-post/media-picker';
import { NewPostHeader } from '@/features/new-post/new-post-header';
import type { FeedPost } from '@/features/members/feed-post';
import { useVisiblePost } from '@/features/post/visible-post';
import { usePressOnce } from '@/hooks/use-press-once';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useSheetTop } from '@/hooks/use-sheet-top';
import { useTranslation } from '@/i18n';
import type { Feeling } from '@/lib/data/update-feelings';
import type { EditMedia } from '@/lib/edit-update';
import { ownsAsTrainer, useSession } from '@/lib/session';

import { useSaveEdit } from './use-edit-update';

/**
 * Edit update, opened from the "…" on a trainer's own update: the same four fields as New update,
 * filled in. Anyone else who reaches it by a link goes back to Updates (rule R4).
 */
export function EditUpdateScreen({ updateKey }: { updateKey: string | undefined }) {
  const { t } = useTranslation();
  const session = useSession();
  const top = useSheetTop(spacing.sm);
  const { post, failed, reload } = useVisiblePost(updateKey);

  if (!session || post === null || (post && !ownsAsTrainer(session, post.author.id))) {
    return <Redirect href="/members/home" />;
  }
  if (!post) {
    return (
      <View className="flex-1 bg-background px-md pt-md" style={top}>
        {failed ? <LoadProblem title={t('members.post.cantLoad')} onRetry={reload} /> : null}
      </View>
    );
  }
  return <EditUpdateForm post={post} />;
}

function EditUpdateForm({ post }: { post: FeedPost }) {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isTablet } = useScreenSize();
  const [media, setMedia] = useState<EditMedia[]>(post.media);
  const [horse, setHorse] = useState(post.horseId);
  const [feeling, setFeeling] = useState<Feeling | undefined>(post.feeling);
  const [description, setDescription] = useState(post.description ?? '');
  // An update keeps at least one photo or video (rule R4), so Save waits while none is left.
  const ready = media.length > 0;
  const save = useSaveEdit(post.key, () => router.back());
  const submit = usePressOnce(() =>
    save({ media, horseId: horse, feeling, description: description.trim() || undefined }),
  );

  return (
    <PopupHost className="flex-1 bg-background">
      <NewPostHeader
        title={t('editUpdate.title')}
        action={t('editUpdate.save')}
        submitId="edit-update-submit"
        ready={ready}
        busy={submit.busy}
        onCancel={() => router.back()}
        onSubmit={submit.press}
      />
      <FormScroll
        contentContainerClassName={`gap-lg self-center px-md pt-sm tablet:max-w-form ${submit.busy ? 'opacity-70' : ''}`}
        pointerEvents={submit.busy ? 'none' : 'auto'}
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
    </PopupHost>
  );
}
