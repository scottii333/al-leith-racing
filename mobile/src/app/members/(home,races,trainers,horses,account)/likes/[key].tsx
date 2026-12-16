import { useLocalSearchParams } from 'expo-router';

import { LikesSheet } from '@/features/post/likes-sheet';

/** Who liked a post, as a sheet that slides up over the post. */
export default function MembersLikesRoute() {
  const { key } = useLocalSearchParams<{ key: string }>();
  return <LikesSheet postKey={key} />;
}
