import { Image } from 'expo-image';
import { Pressable } from 'react-native';

import { useTranslation } from '@/i18n';

import { DoubleTapLike } from './double-tap-like';
import { usePhotoView } from './photo-view';

type PostPhotoProps = {
  uri: string;
  postKey: string;
  liked: boolean;
  horse?: string;
  /** True while this photo is the one on screen: it counts as seen after a moment. */
  active: boolean;
  width: number;
  height: number;
  /** In the feed: a tap opens the update. Left out on its own page, where a double-tap likes it. */
  onOpen?: () => void;
};

/** One photo of an update, edge to edge. */
export function PostPhoto({
  uri,
  postKey,
  liked,
  horse,
  active,
  width,
  height,
  onOpen,
}: PostPhotoProps) {
  const { t } = useTranslation();
  usePhotoView(postKey, active);
  const alt = horse ? t('members.post.photoAbout', { horse }) : t('members.post.photo');
  const picture = (
    <Image
      source={{ uri }}
      alt={alt}
      contentFit="cover"
      transition={200}
      style={{ width, height }}
    />
  );
  if (!onOpen) {
    return (
      <DoubleTapLike postKey={postKey} liked={liked}>
        {picture}
      </DoubleTapLike>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('members.post.open')}
      onPress={onOpen}
      className="active:opacity-70"
    >
      {picture}
    </Pressable>
  );
}
