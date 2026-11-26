import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PageHeader } from '@/components/ui/page-header';
import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { size, spacing } from '@/constants/theme';
import { PostCard } from '@/features/members/post-card';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';

import { useVisiblePost } from './all-posts';

// The post stops growing on a tablet, as in the feed.
const POST_MAX = size.form;

/** One post on its own page, opened from the feed or a profile's Posts. */
export function PostScreen({ postKey }: { postKey: string | undefined }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width } = useScreenSize();
  const postWidth = Math.min(width, POST_MAX);
  const { paddingLeft } = useSafePadding({ side: spacing.md });
  const post = useVisiblePost(postKey);
  if (!post)
    return (
      <ScreenPlaceholder title={t('members.post.title')} message={t('members.post.notFound')} />
    );

  return (
    <ScrollView
      className="bg-background"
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
      </View>
      <View className="self-center" style={{ width: postWidth }}>
        <PostCard
          post={post}
          width={postWidth}
          photoHeight={Math.round(postWidth * 0.92)}
          edge={paddingLeft}
        />
      </View>
    </ScrollView>
  );
}
