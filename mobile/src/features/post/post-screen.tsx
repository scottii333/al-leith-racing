import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadProblem } from '@/components/ui/load-problem';
import { PageHeader } from '@/components/ui/page-header';
import { pullDownControl, PullDownNote } from '@/components/ui/pull-down';
import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { size, spacing } from '@/constants/theme';
import { PostCard } from '@/features/members/post-card';
import { PostCardPlaceholders } from '@/features/members/post-card-placeholder';
import { reloadTogether, usePullRefresh } from '@/hooks/use-pull-refresh';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTranslation } from '@/i18n';
import { loadState } from '@/lib/api/load-state';
import { useRefreshUpdateLists } from '@/lib/api/refresh-lists';

import { useVisiblePost } from './visible-post';

// The post stops growing on a tablet, as in the feed.
const POST_MAX = size.form;

/**
 * One post on its own page, opened from the feed, a profile's Posts or a notification. From the
 * feed it shows at once; from a link it loads from our server.
 */
export function PostScreen({ postKey }: { postKey: string | undefined }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width } = useScreenSize();
  const postWidth = Math.min(width, POST_MAX);
  const { paddingLeft } = useSafePadding({ side: spacing.md });
  const server = useVisiblePost(postKey);
  const { post } = server;
  const slow = useSlowWait(server.waiting);
  const state = loadState({ loaded: post !== undefined, slow, failed: server.failed });
  // The comments, replies, likers and viewers are asked again only where they are on screen.
  const refreshLists = useRefreshUpdateLists(post?.key);
  const pull = usePullRefresh(
    reloadTogether([server.reload, refreshLists]),
    server.failed && state === 'ready',
  );
  if (post === null)
    return (
      <ScreenPlaceholder
        title={t('members.post.title')}
        message={t('members.post.notFound')}
        icon="play-circle"
        back={{ label: t('members.post.back'), fallback: '/members/home' }}
      />
    );

  return (
    <ScrollView
      className="bg-background"
      refreshControl={pullDownControl(pull)}
      contentInsetAdjustmentBehavior="never"
      contentContainerClassName="gap-md"
      contentContainerStyle={{
        paddingTop: insets.top + spacing.sm,
        paddingBottom: insets.bottom + size.tabBar + spacing.xl,
      }}
    >
      <View className="self-center" style={{ width: postWidth, paddingHorizontal: paddingLeft }}>
        <PageHeader
          title={t('members.post.title')}
          backLabel={t('members.post.back')}
          fallback="/members/home"
        />
        <PullDownNote pull={pull} />
      </View>
      <View className="self-center" style={{ width: postWidth }}>
        {post && state === 'ready' ? (
          <PostCard
            post={post}
            width={postWidth}
            photoHeight={Math.round(postWidth * 0.92)}
            edge={paddingLeft}
          />
        ) : null}
        {state === 'shimmer' ? (
          <PostCardPlaceholders width={postWidth} edge={paddingLeft} cards={1} />
        ) : null}
        {state === 'problem' ? (
          <View style={{ paddingHorizontal: paddingLeft }}>
            <LoadProblem title={t('members.post.cantLoad')} onRetry={server.reload} />
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}
