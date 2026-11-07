import { useLocalSearchParams } from 'expo-router';

import { CommentsSheet } from '@/features/post/comments-sheet';

/** A post's comments, as a sheet that slides up over the post. */
export default function MembersCommentsRoute() {
  const { key } = useLocalSearchParams<{ key: string }>();
  return <CommentsSheet postKey={key} />;
}
