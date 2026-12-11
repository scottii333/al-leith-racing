import { Image } from 'expo-image';
import { useRef } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { GlassChip } from '@/components/ui/glass-chip';
import { PageDots } from '@/components/ui/page-dots';
import { UpdateVideo, type UpdateVideoHandle } from '@/components/ui/update-video';
import { spacing } from '@/constants/theme';
import { type FeedPost, type PostMediaItem } from '@/features/members/sample-posts';
import { usePageProgress } from '@/hooks/use-page-progress';
import { useTranslation } from '@/i18n';
import { recordView, viewerOf } from '@/lib/data/update-views';
import { useSession } from '@/lib/session';

import { DoubleTapLike } from './double-tap-like';
import { useVideoWords } from './video-words';

type PostMediaProps = {
  post: FeedPost;
  width: number;
  height: number;
  /** In the feed: a tap opens the post. Left out on the post's page, where a double-tap likes it. */
  onOpen?: () => void;
  /** False once the post is scrolled out of view: its video pauses. */
  onScreen?: boolean;
};

/**
 * The video or photo, or a sideways strip of them with "1/2" and dots, and a sample says so on it.
 * Each item handles its own tap, so a sideways swipe always reaches the strip.
 */
export function PostMedia({ post, width, height, onOpen, onScreen = true }: PostMediaProps) {
  const { t } = useTranslation();
  const { media } = post;
  const { progress, index, onScroll } = usePageProgress(width, media.length);
  const badge = post.sample ? t('members.post.sample') : undefined;
  const several = media.length > 1;

  return (
    <View>
      <View style={{ width, height }}>
        <Animated.FlatList
          data={media}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          keyExtractor={(_, position) => String(position)}
          onScroll={onScroll}
          scrollEventThrottle={16}
          renderItem={({ item, index: position }) => (
            <MediaItem
              item={item}
              postKey={post.key}
              horse={post.horse}
              active={onScreen && position === index}
              width={width}
              height={height}
              onOpen={onOpen}
            />
          )}
        />
        {badge ? (
          <View pointerEvents="none" className="absolute bottom-0 start-0 p-compact">
            <View className="rounded-full bg-primary px-compact py-xs">
              <Text className="text-caption font-semibold text-on-primary">{badge}</Text>
            </View>
          </View>
        ) : null}
        {several ? (
          <View pointerEvents="none" className="absolute end-0 top-0 p-compact">
            <GlassChip
              label={t('members.post.photoCount', {
                index: String(index + 1),
                total: String(media.length),
              })}
            />
          </View>
        ) : null}
      </View>
      {several ? (
        <View className="pt-sm">
          <PageDots
            count={media.length}
            progress={progress}
            dot={spacing.xs}
            long={spacing.compact}
            gap={spacing.xs}
          />
        </View>
      ) : null}
    </View>
  );
}

type MediaItemProps = {
  item: PostMediaItem;
  postKey: string;
  horse: string;
  active: boolean;
  width: number;
  height: number;
  /** In the feed: a tap opens the update. Left out on its own page, where a double-tap likes it. */
  onOpen?: () => void;
};

/**
 * One photo or video. In the feed a tap on a playing video pauses it, otherwise it opens the
 * update; on the update's page one tap plays or pauses and a double-tap likes it.
 */
function MediaItem({ item, postKey, horse, active, width, height, onOpen }: MediaItemProps) {
  const { t } = useTranslation();
  const words = useVideoWords(horse);
  const viewer = viewerOf(useSession());
  const video = useRef<UpdateVideoHandle>(null);
  const shown =
    item.kind === 'video' ? (
      <UpdateVideo
        ref={video}
        uri={item.uri}
        poster={item.poster}
        seconds={item.seconds}
        active={active}
        width={width}
        height={height}
        words={words}
        withPositionBar={!onOpen}
        onPlay={() => recordView(postKey, viewer)}
      />
    ) : (
      <Image
        source={item.source}
        alt={horse}
        contentFit="cover"
        transition={200}
        style={{ width, height }}
      />
    );
  if (!onOpen) {
    return (
      <DoubleTapLike
        postKey={postKey}
        accessible={item.kind !== 'video'}
        onSingleTap={() => video.current?.toggle()}
      >
        {shown}
      </DoubleTapLike>
    );
  }
  return (
    <Pressable
      // A video has its own buttons inside, so screen readers reach those and open the update
      // with the "Open update" action instead of one big button that hides them.
      accessible={item.kind !== 'video'}
      accessibilityRole="button"
      accessibilityLabel={t('members.post.open')}
      accessibilityActions={
        item.kind === 'video' ? [{ name: 'activate', label: t('members.post.open') }] : undefined
      }
      onAccessibilityAction={() => onOpen()}
      onPress={() => (video.current?.isPlaying() ? video.current.toggle() : onOpen())}
    >
      {shown}
    </Pressable>
  );
}
