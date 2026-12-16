import { type Href, Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { CommentsLink, LikedBy, PostActions } from '@/features/post/post-footer';
import { PostMedia } from '@/features/post/post-media';
import { SeenBy } from '@/features/post/seen-by';
import { InitialsAvatar } from '@/components/ui/initials-avatar';
import { guardLinkPress, useOpenScreen } from '@/hooks/use-open-screen';
import { useTranslation } from '@/i18n';
import { formatMoment } from '@/lib/format-date';

import type { FeedPost } from './feed-post';

const AVATAR = 36;

type PostCardProps = {
  post: FeedPost;
  width: number;
  photoHeight: number;
  edge: number;
  /** The post's own page, opened by tapping the photo. Left out on that page itself. */
  openHref?: Href;
  /** False once the post is scrolled out of view, so its video stops playing. */
  onScreen?: boolean;
};

/** One update: who posted it, the video (or videos) from edge to edge, the actions and the words. */
export function PostCard({ post, width, photoHeight, edge, openHref, onScreen }: PostCardProps) {
  const { t, language } = useTranslation();
  const openScreen = useOpenScreen();
  const { author } = post;
  const meta = `${t('members.roles.trainer')} · ${formatMoment(post.createdAt, language)}`;

  return (
    <View className="gap-sm">
      {/* Tapping who posted opens their profile. */}
      <Link href={`/members/member/${author.id}`} onPress={guardLinkPress} asChild>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('community.open', { name: author.name })}
          className="min-h-touch flex-row items-center gap-compact active:opacity-70"
          style={{ paddingHorizontal: edge }}
        >
          <InitialsAvatar
            name={author.name}
            size={AVATAR}
            textClassName="text-caption font-semibold"
          />
          <View className="flex-1">
            <Text className="text-label font-semibold text-foreground" numberOfLines={1}>
              {author.name}
            </Text>
            <Text className="text-caption text-muted" numberOfLines={1}>
              {meta}
            </Text>
          </View>
        </Pressable>
      </Link>

      {/* In the feed a tap opens the post; on the post's own page a double-tap likes it. */}
      <PostMedia
        post={post}
        width={width}
        height={photoHeight}
        onOpen={openHref ? () => openScreen(openHref) : undefined}
        onScreen={onScreen}
      />
      <PostActions post={post} edge={edge} />
      <SeenBy postKey={post.key} author={author.id} edge={edge} onScreen={onScreen} />
      <LikedBy post={post} edge={edge} />

      <Text className="text-body text-foreground" style={{ paddingHorizontal: edge }}>
        <Text className="font-semibold">{post.horse}</Text>
      </Text>
      <CommentsLink postKey={post.key} edge={edge} />
    </View>
  );
}
