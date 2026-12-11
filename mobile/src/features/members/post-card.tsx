import { type Href, Link, useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { CommentsLink, LikedBy, PostActions } from '@/features/post/post-footer';
import { PostMedia } from '@/features/post/post-media';
import { SeenBy } from '@/features/post/seen-by';
import { TrainerPhoto } from '@/features/team/trainer-photo';
import { useTranslation } from '@/i18n';

import type { FeedPost } from './sample-posts';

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
  const { t } = useTranslation();
  const router = useRouter();
  const { author } = post;
  // A sample update has no date of its own, so it says "Sample video" instead of inventing one.
  const meta = `${t(`team.members.${author.key}.role`)} · ${t('members.post.sample')}`;

  return (
    <View className="gap-sm">
      {/* Tapping who posted opens their profile. */}
      <Link href={`/members/member/${author.key}`} asChild>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('community.open', { name: t(`team.members.${author.key}.name`) })}
          className="min-h-touch flex-row items-center gap-compact active:opacity-70"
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

      {/* In the feed a tap opens the post; on the post's own page a double-tap likes it. */}
      <PostMedia
        post={post}
        width={width}
        height={photoHeight}
        onOpen={openHref ? () => router.push(openHref) : undefined}
        onScreen={onScreen}
      />
      <PostActions postKey={post.key} edge={edge} />
      <SeenBy postKey={post.key} author={post.author.key} edge={edge} />
      <LikedBy postKey={post.key} edge={edge} />

      <Text className="text-body text-foreground" style={{ paddingHorizontal: edge }}>
        <Text className="font-semibold">{post.horse}</Text>
        {post.sample ? ` ${t('members.post.sampleCaption')}` : null}
      </Text>
      <CommentsLink postKey={post.key} edge={edge} />
    </View>
  );
}
