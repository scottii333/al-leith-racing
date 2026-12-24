import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { FormScroll } from '@/components/ui/form-scroll';
import { PopupHost } from '@/components/ui/popup-host';
import { LoadProblem } from '@/components/ui/load-problem';
import { size, spacing } from '@/constants/theme';
import { DescriptionField } from '@/features/new-post/description-field';
import { FeelingField } from '@/features/new-post/feeling-field';
import { HorseField } from '@/features/new-post/horse-field';
import { MediaPicker } from '@/features/new-post/media-picker';
import { NewPostHeader } from '@/features/new-post/new-post-header';
import { useVisiblePost } from '@/features/post/visible-post';
import { useHeldSave } from '@/hooks/use-close-page';
import { useSheetBottom } from '@/hooks/use-sheet-bottom';
import { useSheetTop } from '@/hooks/use-sheet-top';
import { useTranslation } from '@/i18n';
import type { ServerUpdate } from '@/lib/api/updates';
import type { Feeling } from '@/lib/data/update-feelings';
import { type EditMedia, heldMedia } from '@/lib/edit-update';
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
  const { update, post, failed, reload } = useVisiblePost(updateKey);

  if (!session || post === null || (post && !ownsAsTrainer(session, post.author.id))) {
    return <Redirect href="/members/home" />;
  }
  if (!update || !post) {
    return (
      <View className="flex-1 bg-background px-md pt-md" style={top}>
        {failed ? <LoadProblem title={t('members.post.cantLoad')} onRetry={reload} /> : null}
      </View>
    );
  }
  return <EditUpdateForm update={update} />;
}

/** The form starts from our server's update, not the post, which leaves out the files that cannot be shown. */
function EditUpdateForm({ update }: { update: ServerUpdate }) {
  const { t } = useTranslation();
  const router = useRouter();
  const bottom = useSheetBottom();
  const [media, setMedia] = useState<EditMedia[]>(() => heldMedia(update));
  const [horse, setHorse] = useState(update.horseId);
  const [feeling, setFeeling] = useState<Feeling | undefined>(update.feeling);
  const [description, setDescription] = useState(update.description ?? '');
  // An update keeps at least one photo or video (rule R4), so Save waits while none is left.
  const ready = media.length > 0;
  const save = useSaveEdit(update.id);
  const submit = useHeldSave('home', (leave) =>
    save({ media, horseId: horse, feeling, description: description.trim() || undefined }, leave),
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
        contentContainerClassName={`gap-lg self-center px-md pt-sm ${submit.busy ? 'opacity-70' : ''}`}
        pointerEvents={submit.busy ? 'none' : 'auto'}
        contentContainerStyle={{ width: '100%', paddingBottom: bottom }}
      >
        <MediaPicker
          media={media}
          onChange={setMedia}
          previewHeight={size.storyPhoto + spacing.xl}
        />
        <HorseField value={horse} onChange={setHorse} />
        <FeelingField value={feeling} onChange={setFeeling} />
        <DescriptionField value={description} onChange={setDescription} />
      </FormScroll>
    </PopupHost>
  );
}
