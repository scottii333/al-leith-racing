import { type Href, Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { OwnUpdateMenu } from '@/features/edit-update/own-update-menu';
import { CommentsLink, PostActions } from '@/features/post/post-footer';
import { PostMedia } from '@/features/post/post-media';
import { SeenBy } from '@/features/post/seen-by';
import { InitialsAvatar } from '@/components/ui/initials-avatar';
import { MoreMenu } from '@/components/ui/more-menu';
import { spacing } from '@/constants/theme';
import { mayReportUpdate } from '@/features/report/report-target';
import { guardLinkPress, useOpenScreen } from '@/hooks/use-open-screen';
import { useTranslation } from '@/i18n';
import { formatMoment } from '@/lib/format-date';
import { ownsAsTrainer, useSession } from '@/lib/session';

import type { FeedPost } from './feed-post';
import { PostAuthorLine } from './post-author-line';
import { PostCaption } from './post-caption';
import { postMeta } from './post-meta';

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
  // Only an owner reports an update; our server checks again (rule R22).
  const session = useSession();
  const canReport = mayReportUpdate(session);
  // A trainer changes their own update from the feed; its own page has no menu (rule R4).
  const ownInFeed = openHref !== undefined && ownsAsTrainer(session, author.id);
  const hasMenu = canReport || ownInFeed;
  const meta = postMeta({
    role: t('members.roles.trainer'),
    moment: formatMoment(post.createdAt, language),
    edited: post.editedAt ? t('editUpdate.edited') : undefined,
  });

  // The feeling is part of the header line, so the button's name reads it too.
  const openLabel = post.feeling
    ? `${t('community.open', { name: author.name })}, ${t('members.post.isFeeling')} ${t(`newPost.feelings.${post.feeling}`)}`
    : t('community.open', { name: author.name });

  return (
    <View className="gap-sm">
      <View className="flex-row items-center">
        {/* Tapping who posted opens their profile. */}
        <Link href={`/members/member/${author.id}`} onPress={guardLinkPress} asChild>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={openLabel}
            className="min-h-touch flex-1 flex-row items-center gap-compact active:opacity-70"
            style={{ paddingStart: edge, paddingEnd: hasMenu ? spacing.sm : edge }}
          >
            <InitialsAvatar
              name={author.name}
              photoUrl={author.photoUrl}
              size={AVATAR}
              textClassName="text-caption font-semibold"
            />
            <View className="flex-1">
              <PostAuthorLine name={author.name} feeling={post.feeling} />
              <Text className="text-caption text-muted" numberOfLines={1}>
                {meta}
              </Text>
            </View>
          </Pressable>
        </Link>
        {canReport ? (
          <View style={{ paddingEnd: edge }}>
            <MoreMenu
              label={t('profile.more')}
              actions={[
                { id: 'report', label: t('reportSheet.update'), icon: 'flag', destructive: true },
              ]}
              onSelect={() => openScreen(`/members/report/${post.key}?kind=update`)}
              testID="post-more"
            />
          </View>
        ) : null}
        {ownInFeed ? <OwnUpdateMenu id={post.key} edge={edge} /> : null}
      </View>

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

      <PostCaption post={post} edge={edge} shortened={openHref !== undefined} />
      <CommentsLink postKey={post.key} count={post.comments} edge={edge} />
    </View>
  );
}
