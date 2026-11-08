import { Image } from 'expo-image';
import { useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';

import { GlassChip } from '@/components/ui/glass-chip';
import { LoopingVideo } from '@/components/ui/looping-video';
import { type FeedPost, photoIndex, type PostMediaItem } from '@/features/members/sample-posts';
import { useTranslation } from '@/i18n';

import { DoubleTapLike } from './double-tap-like';

type PostMediaProps = {
  post: FeedPost;
  width: number;
  height: number;
  /** In the feed: a tap opens the post. Left out on the post's page, where a double-tap likes it. */
  onOpen?: () => void;
};

/**
 * The photo or video, or a sideways strip of them with "1/2" and dots. The win's label sits on it.
 * Each item handles its own tap, so a sideways swipe always reaches the strip.
 */
export function PostMedia({ post, width, height, onOpen }: PostMediaProps) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const { win, media } = post;
  const badge = win.grade
    ? t('members.post.wonGrade', { grade: t(`report.grades.${win.grade}`) })
    : t('members.post.won');
  const several = media.length > 1;

  return (
    <View>
      <View style={{ width, height }}>
        <FlatList
          data={media}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          keyExtractor={(_, position) => String(position)}
          onMomentumScrollEnd={(event) =>
            setIndex(photoIndex(event.nativeEvent.contentOffset.x, width, media.length))
          }
          renderItem={({ item, index: position }) => {
            const shown = (
              <MediaItem
                item={item}
                active={position === index}
                alt={t(`wins.${win.key}.alt`)}
                width={width}
                height={height}
              />
            );
            return onOpen ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('members.post.open')}
                onPress={onOpen}
              >
                {shown}
              </Pressable>
            ) : (
              <DoubleTapLike postKey={post.key}>{shown}</DoubleTapLike>
            );
          }}
        />
        <View pointerEvents="none" className="absolute bottom-0 start-0 p-compact">
          <View className="rounded-full bg-primary px-compact py-xs">
            <Text className="text-caption font-semibold text-on-primary">{badge}</Text>
          </View>
        </View>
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
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="flex-row justify-center gap-xs pt-sm"
        >
          {media.map((_, position) => (
            <View
              key={String(position)}
              className={`h-xs w-xs rounded-full ${position === index ? 'bg-primary' : 'bg-hairline'}`}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

type MediaItemProps = {
  item: PostMediaItem;
  active: boolean;
  alt: string;
  width: number;
  height: number;
};

function MediaItem({ item, active, alt, width, height }: MediaItemProps) {
  const { t } = useTranslation();
  if (item.kind === 'video') {
    return (
      <LoopingVideo
        uri={item.uri}
        active={active}
        label={t('newPost.video')}
        width={width}
        height={height}
      />
    );
  }
  return (
    <Image
      source={item.source}
      alt={alt}
      contentFit="cover"
      transition={200}
      style={{ width, height }}
    />
  );
}
