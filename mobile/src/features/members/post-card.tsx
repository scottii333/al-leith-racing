import { Image } from 'expo-image';
import { type Href, Link } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';

import { GlassChip } from '@/components/ui/glass-chip';
import { DoubleTapLike } from '@/features/post/double-tap-like';
import { CommentsLink, LikedBy, PostActions } from '@/features/post/post-footer';
import { TrainerPhoto } from '@/features/team/trainer-photo';
import { useTranslation } from '@/i18n';
import { formatDate } from '@/lib/format-date';

import { type FeedPost, photoIndex } from './sample-posts';

const AVATAR = 36;

type PostCardProps = {
  post: FeedPost;
  width: number;
  photoHeight: number;
  edge: number;
  /** The post's own page, opened by tapping the photo. Left out on that page itself. */
  openHref?: Href;
};

/** One post: who posted it, the photo (or photos) from edge to edge, the actions and the words. */
export function PostCard({ post, width, photoHeight, edge, openHref }: PostCardProps) {
  const { t, language } = useTranslation();
  const { author, win } = post;
  const meta = `${t(`team.members.${author.key}.role`)} · ${formatDate(win.isoDate, language)}`;

  return (
    <View className="gap-sm">
      {/* Tapping who posted opens their profile. */}
      <Link href={`/members/member/${author.key}`} asChild>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('community.open', { name: t(`team.members.${author.key}.name`) })}
          className="flex-row items-center gap-compact active:opacity-70"
          style={{ paddingHorizontal: edge }}
        >
          <TrainerPhoto member={author} size={AVATAR} corner={AVATAR / 2} />
          <View className="flex-1">
            <Text className="text-label font-semibold text-foreground" numberOfLines={1}>
              {t(`team.members.${author.key}.name`)}
            </Text>
            <Text className="text-caption text-muted" numberOfLines={1}>
              {meta}
            </Text>
          </View>
        </Pressable>
      </Link>

      {openHref ? (
        // In the feed the photo opens the post; on iPhone it grows into the post's page.
        <Link href={openHref} asChild>
          <Link.Trigger>
            <Pressable accessibilityRole="button" accessibilityLabel={t('members.post.open')}>
              <Link.AppleZoom>
                <View>
                  <PostMedia post={post} width={width} height={photoHeight} />
                </View>
              </Link.AppleZoom>
            </Pressable>
          </Link.Trigger>
        </Link>
      ) : (
        // On the post's own page a double-tap likes the post.
        <>
          <View>
            <DoubleTapLike postKey={post.key}>
              <PostMedia post={post} width={width} height={photoHeight} />
            </DoubleTapLike>
          </View>
        </>
      )}
      <PostActions postKey={post.key} edge={edge} />
      <LikedBy postKey={post.key} edge={edge} />

      <Text className="text-body text-foreground" style={{ paddingHorizontal: edge }}>
        <Text className="font-semibold">{win.horse}</Text>
        {` ${t('members.post.wins', {
          race: t(`wins.${win.key}.race`),
          venue: t(`wins.${win.key}.venue`),
        })}`}
      </Text>
      <CommentsLink postKey={post.key} edge={edge} />
    </View>
  );
}

/** The photo, or a sideways strip of photos with "1/2" and dots. The win's label sits on it. */
function PostMedia({ post, width, height }: { post: FeedPost; width: number; height: number }) {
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
          renderItem={({ item }) => (
            <Image
              source={item}
              alt={t(`wins.${win.key}.alt`)}
              contentFit="cover"
              transition={200}
              style={{ width, height }}
            />
          )}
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
