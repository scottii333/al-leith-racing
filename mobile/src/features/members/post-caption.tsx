import { Text, View } from 'react-native';

import type { FeedPost } from './feed-post';

type PostCaptionProps = { post: FeedPost; edge: number; shortened: boolean };

/** Under the photo: the horse and the trainer's words. Each shows only when there is one. */
export function PostCaption({ post, edge, shortened }: PostCaptionProps) {
  const { horse, description } = post;
  if (!horse && !description) return null;
  return (
    <View className="gap-xs" style={{ paddingHorizontal: edge }}>
      {horse ? <Text className="text-body font-semibold text-foreground">{horse}</Text> : null}
      {description ? (
        <Text className="text-body text-foreground" numberOfLines={shortened ? 3 : undefined}>
          {description}
        </Text>
      ) : null}
    </View>
  );
}
