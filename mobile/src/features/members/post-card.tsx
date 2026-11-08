import { type Href, Link, useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { CommentsLink, LikedBy, PostActions } from '@/features/post/post-footer';
import { PostMedia } from '@/features/post/post-media';
import { TrainerPhoto } from '@/features/team/trainer-photo';
import { useTranslation } from '@/i18n';
import { formatDate } from '@/lib/format-date';

import type { FeedPost } from './sample-posts';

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
  const router = useRouter();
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

      {/* In the feed a tap opens the post; on the post's own page a double-tap likes it. */}
      <PostMedia
        post={post}
        width={width}
        height={photoHeight}
        onOpen={openHref ? () => router.push(openHref) : undefined}
      />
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
