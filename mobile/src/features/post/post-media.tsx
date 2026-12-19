import { useRef } from 'react';
import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { GlassChip } from '@/components/ui/glass-chip';
import { Icon } from '@/components/ui/icon';
import { PageDots } from '@/components/ui/page-dots';
import { UpdateVideo, type UpdateVideoHandle } from '@/components/ui/update-video';
import { spacing } from '@/constants/theme';
import type { FeedPost, PostMediaItem } from '@/features/members/feed-post';
import { usePageProgress } from '@/hooks/use-page-progress';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { useRecordView } from '@/lib/api/update-views';

import { DoubleTapLike } from './double-tap-like';
import { PostPhoto } from './post-photo';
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
 * The video, or a sideways strip of videos with "1/2" and dots. Each item handles its own tap, so a
 * sideways swipe always reaches the strip.
 */
export function PostMedia({ post, width, height, onOpen, onScreen = true }: PostMediaProps) {
  const { t } = useTranslation();
  const { media } = post;
  const { progress, index, onScroll } = usePageProgress(width, media.length);
  const several = media.length > 1;
  if (media.length === 0) return <NoVideo width={width} height={height} onOpen={onOpen} />;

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
          extraData={post.likes.mine}
          renderItem={({ item, index: position }) => (
            <MediaItem
              item={item}
              postKey={post.key}
              liked={post.likes.mine}
              horse={post.horse}
              active={onScreen && position === index}
              width={width}
              height={height}
              onOpen={onOpen}
            />
          )}
        />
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
  liked: boolean;
  horse?: string;
  active: boolean;
  width: number;
  height: number;
  /** In the feed: a tap opens the update. Left out on its own page, where a double-tap likes it. */
  onOpen?: () => void;
};

/**
 * One photo or video. In the feed a tap on a playing video pauses it, otherwise it opens the update; on the
 * update's page one tap plays or pauses and a double-tap likes it.
 */
function MediaItem({ item, postKey, liked, horse, active, width, height, onOpen }: MediaItemProps) {
  if (item.kind === 'photo') {
    return (
      <PostPhoto
        uri={item.uri}
        postKey={postKey}
        liked={liked}
        horse={horse}
        active={active}
        width={width}
        height={height}
        onOpen={onOpen}
      />
    );
  }
  return (
    <VideoItem
      item={item}
      postKey={postKey}
      liked={liked}
      horse={horse}
      active={active}
      width={width}
      height={height}
      onOpen={onOpen}
    />
  );
}

type VideoItemProps = Omit<MediaItemProps, 'item'> & {
  item: Extract<PostMediaItem, { kind: 'video' }>;
};

function VideoItem({ item, postKey, liked, horse, active, width, height, onOpen }: VideoItemProps) {
  const { t } = useTranslation();
  const words = useVideoWords(horse);
  const recordView = useRecordView();
  const video = useRef<UpdateVideoHandle>(null);
  const shown = (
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
      onPlay={() => recordView(postKey)}
    />
  );
  if (!onOpen) {
    return (
      <DoubleTapLike
        postKey={postKey}
        liked={liked}
        accessible={false}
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
      accessible={false}
      accessibilityRole="button"
      accessibilityLabel={t('members.post.open')}
      accessibilityActions={[{ name: 'activate', label: t('members.post.open') }]}
      onAccessibilityAction={() => onOpen()}
      onPress={() => (video.current?.isPlaying() ? video.current.toggle() : onOpen())}
    >
      {shown}
    </Pressable>
  );
}

type NoVideoProps = { width: number; height: number; onOpen?: () => void };

/** A still, plain block with the horse sign while the update's video is being prepared on our server. */
function NoVideo({ width, height, onOpen }: NoVideoProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const notReady = t('members.post.videoNotReady');
  const block = (
    <View
      accessible={!onOpen}
      accessibilityLabel={onOpen ? undefined : notReady}
      className="items-center justify-center bg-tint"
      style={{ width, height }}
    >
      <Icon name="horse" size={Math.round(width * 0.16)} color={theme.muted} />
    </View>
  );
  if (!onOpen) return block;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('members.post.open')}
      accessibilityHint={notReady}
      onPress={onOpen}
      className="active:opacity-70"
    >
      {block}
    </Pressable>
  );
}
